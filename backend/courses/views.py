from datetime import timedelta

from django.db.models import Avg, Count, F, Max, Q
from django.utils import timezone
from rest_framework import status
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from users.models import Notification, notify
from users.permissions import IsAdmin

from .models import (
    Certificate,
    Course,
    DiscussionPost,
    Enrollment,
    Lesson,
    LessonNote,
    LessonProgress,
    PostFlag,
    Quiz,
    QuizAttempt,
    Review,
)
from .permissions import can_view_course_content, get_enrollment, manages_course
from .progress import (
    completed_lesson_ids,
    completed_lesson_ids_str,
    is_lesson_locked,
    mark_lesson_complete,
    recompute_course_rating,
)
from .serializers import (
    CertificateSerializer,
    CourseSerializer,
    DiscussionPostSerializer,
    EnrollmentSerializer,
    EnrollRequestSerializer,
    QuestionFullSerializer,
    QuizSummarySerializer,
    QuizTakeSerializer,
    ReviewSerializer,
)


def _error(message: str, code: int) -> Response:
    return Response({"error": message}, status=code)


def _published_courses():
    return (
        Course.objects.filter(status=Course.Status.PUBLISHED)
        .select_related("instructor")
        .prefetch_related("lessons")
    )


def _enrollment_progress_map(user) -> dict[int, int]:
    if not user.is_authenticated:
        return {}
    return dict(
        Enrollment.objects.filter(student=user).values_list("course_id", "progress")
    )


def course_context(request, course: Course) -> dict:
    """Serializer context describing what `request.user` may see of `course`."""
    user = request.user
    context = {
        "request": request,
        "course": course,
        "completed_lesson_ids": set(),
        "full_access": False,
        "manages_course": manages_course(user, course),
        "enrollment_progress": {},
    }
    enrollment = get_enrollment(user, course)
    if enrollment:
        context["completed_lesson_ids"] = completed_lesson_ids_str(enrollment)
        context["enrollment_progress"] = {course.pk: enrollment.progress}
    context["full_access"] = bool(enrollment) or context["manages_course"]
    return context


def _best_scores(user, quizzes) -> dict[int, int]:
    if not user.is_authenticated:
        return {}
    rows = (
        QuizAttempt.objects.filter(student=user, quiz__in=quizzes)
        .values("quiz_id")
        .annotate(best=Max("score"))
    )
    return {row["quiz_id"]: row["best"] for row in rows}


# ------------------------------------------------------------------ catalog


class CourseListView(ListAPIView):
    """Published catalog. Filters: `?q=`, `?category=`, `?level=`."""

    permission_classes = [AllowAny]
    serializer_class = CourseSerializer

    def get_queryset(self):
        qs = _published_courses()
        params = self.request.query_params
        q = params.get("q", "").strip()
        if q:
            qs = qs.filter(
                Q(title__icontains=q)
                | Q(description__icontains=q)
                | Q(category__icontains=q)
                | Q(instructor__display_name__icontains=q)
            )
        if params.get("category"):
            qs = qs.filter(category__iexact=params["category"].strip())
        if params.get("level"):
            qs = qs.filter(level__iexact=params["level"].strip())
        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["strip_content"] = True
        context["enrollment_progress"] = _enrollment_progress_map(self.request.user)
        return context


class CourseDetailView(RetrieveAPIView):
    """Course detail. Drafts are visible only to their instructor and admins."""

    permission_classes = [AllowAny]
    serializer_class = CourseSerializer
    lookup_field = "slug"

    def get_queryset(self):
        qs = Course.objects.select_related("instructor").prefetch_related("lessons")
        user = self.request.user
        if not user.is_authenticated:
            return qs.filter(status=Course.Status.PUBLISHED)
        if getattr(user, "role", None) == "admin":
            return qs
        return qs.filter(Q(status=Course.Status.PUBLISHED) | Q(instructor=user))

    def retrieve(self, request, *args, **kwargs):
        course = self.get_object()
        data = CourseSerializer(course, context=course_context(request, course)).data
        quizzes = list(
            course.quizzes.filter(is_published=True).prefetch_related("questions")
        )
        data["quizzes"] = QuizSummarySerializer(
            quizzes,
            many=True,
            context={"best_scores": _best_scores(request.user, quizzes)},
        ).data
        data["reviewCount"] = course.reviews.count()
        return Response(data)


# --------------------------------------------------------------- enrollment


class MyEnrollmentsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        enrollments = (
            Enrollment.objects.filter(student=request.user)
            .select_related("student", "course", "course__instructor")
            .prefetch_related("course__lessons")
        )
        data = EnrollmentSerializer(
            enrollments,
            many=True,
            context={"request": request, "strip_content": True},
        ).data
        return Response(data)


class EnrollView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = EnrollRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        slug = serializer.validated_data["courseSlug"]
        try:
            course = Course.objects.select_related("instructor").get(
                slug=slug,
                status=Course.Status.PUBLISHED,
            )
        except Course.DoesNotExist:
            return _error("Course not found.", status.HTTP_404_NOT_FOUND)

        if request.user.role != "student":
            return _error(
                "Only student accounts can enroll in courses.",
                status.HTTP_403_FORBIDDEN,
            )

        enrollment, created = Enrollment.objects.get_or_create(
            student=request.user,
            course=course,
        )
        if created:
            Course.objects.filter(pk=course.pk).update(
                enrollment_count=F("enrollment_count") + 1,
            )
            enrollment.course.refresh_from_db(fields=["enrollment_count"])
            notify(
                request.user,
                f"You're enrolled in {course.title}. Start with lesson 1.",
                Notification.Types.SUCCESS,
                f"/courses/{course.slug}",
            )
            notify(
                course.instructor,
                f"{request.user.display_name} enrolled in {course.title}.",
                Notification.Types.INFO,
                "/instructor/analytics",
            )

        payload = EnrollmentSerializer(
            enrollment,
            context={"request": request, "strip_content": True},
        ).data
        return Response(
            payload,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class LessonCompleteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, slug: str, lesson_id: int):
        try:
            course = (
                Course.objects.select_related("instructor")
                .prefetch_related("lessons")
                .get(slug=slug, status=Course.Status.PUBLISHED)
            )
        except Course.DoesNotExist:
            return _error("Course not found.", status.HTTP_404_NOT_FOUND)

        lesson = next((item for item in course.lessons.all() if item.pk == lesson_id), None)
        if lesson is None:
            return _error("Lesson not found.", status.HTTP_404_NOT_FOUND)

        enrollment = get_enrollment(request.user, course)
        if enrollment is None:
            return _error("Enroll in this course first.", status.HTTP_403_FORBIDDEN)

        completed = completed_lesson_ids(enrollment)
        if is_lesson_locked(lesson, course.lessons.all(), completed):
            return _error(
                "Complete the previous lesson first.",
                status.HTTP_400_BAD_REQUEST,
            )

        mark_lesson_complete(enrollment, lesson)
        enrollment.refresh_from_db()

        course_data = CourseSerializer(
            course,
            context=course_context(request, course),
        ).data
        return Response(
            {
                "enrollment": EnrollmentSerializer(
                    enrollment,
                    context={"request": request, "strip_content": True},
                ).data,
                "course": course_data,
            },
        )


# ------------------------------------------------------------------ quizzes


class MyQuizzesView(APIView):
    """Published quizzes from the courses the student is enrolled in."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        quizzes = list(
            Quiz.objects.filter(
                is_published=True,
                course__enrollments__student=request.user,
            )
            .select_related("course")
            .prefetch_related("questions")
            .distinct()
        )
        data = QuizSummarySerializer(
            quizzes,
            many=True,
            context={"best_scores": _best_scores(request.user, quizzes)},
        ).data
        return Response({"quizzes": data})


def _get_quiz_for(request, quiz_id: int):
    """Return (quiz, error_response). Learners need enrollment + a published quiz."""
    try:
        quiz = (
            Quiz.objects.select_related("course")
            .prefetch_related("questions")
            .get(pk=quiz_id)
        )
    except Quiz.DoesNotExist:
        return None, _error("Quiz not found.", status.HTTP_404_NOT_FOUND)
    if manages_course(request.user, quiz.course):
        return quiz, None
    if not quiz.is_published or quiz.course.status != Course.Status.PUBLISHED:
        return None, _error("Quiz not found.", status.HTTP_404_NOT_FOUND)
    if get_enrollment(request.user, quiz.course) is None:
        return None, _error(
            "Enroll in this course to take its quizzes.",
            status.HTTP_403_FORBIDDEN,
        )
    return quiz, None


class QuizDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, quiz_id: int):
        quiz, error = _get_quiz_for(request, quiz_id)
        if error:
            return error
        data = QuizTakeSerializer(
            quiz,
            context={"best_scores": _best_scores(request.user, [quiz])},
        ).data
        return Response({"quiz": data})


class QuizSubmitView(APIView):
    """Grade server-side so the answer key never ships to the browser early."""

    permission_classes = [IsAuthenticated]

    def post(self, request, quiz_id: int):
        quiz, error = _get_quiz_for(request, quiz_id)
        if error:
            return error
        questions = list(quiz.questions.all())
        if not questions:
            return _error("This quiz has no questions yet.", status.HTTP_400_BAD_REQUEST)

        raw = request.data.get("answers")
        if not isinstance(raw, list):
            return _error("answers must be a list.", status.HTTP_400_BAD_REQUEST)
        answers = []
        for i in range(len(questions)):
            value = raw[i] if i < len(raw) else -1
            answers.append(value if isinstance(value, int) and not isinstance(value, bool) else -1)

        correct = sum(
            1 for question, picked in zip(questions, answers)
            if picked == question.correct_index
        )
        score = round(100 * correct / len(questions))
        attempt = QuizAttempt.objects.create(
            quiz=quiz,
            student=request.user,
            answers=answers,
            score=score,
            passed=score >= quiz.pass_percent,
        )
        review = []
        for question, picked in zip(questions, answers):
            item = QuestionFullSerializer(question).data
            item["picked"] = picked
            review.append(item)
        return Response(
            {
                "attempt": {
                    "id": str(attempt.pk),
                    "score": attempt.score,
                    "passed": attempt.passed,
                    "correct": correct,
                    "total": len(questions),
                    "passPercent": quiz.pass_percent,
                    "completedAt": attempt.completed_at,
                },
                "review": review,
            },
            status=status.HTTP_201_CREATED,
        )


# ------------------------------------------------------------- certificates


def _certificates():
    return Certificate.objects.select_related(
        "enrollment__student",
        "enrollment__course__instructor",
    )


class MyCertificatesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = _certificates().filter(enrollment__student=request.user)
        return Response({"certificates": CertificateSerializer(qs, many=True).data})


class CertificateVerifyView(APIView):
    """Public: anyone holding the code can verify a certificate."""

    permission_classes = [AllowAny]

    def get(self, request, code: str):
        certificate = _certificates().filter(code=code).first()
        if certificate is None:
            return _error("Certificate not found.", status.HTTP_404_NOT_FOUND)
        return Response({"certificate": CertificateSerializer(certificate).data})


# ------------------------------------------------------------------ reviews


class CourseReviewsView(APIView):
    def get_permissions(self):
        return [AllowAny()] if self.request.method == "GET" else [IsAuthenticated()]

    def _course(self, slug: str):
        return Course.objects.filter(slug=slug, status=Course.Status.PUBLISHED).first()

    def get(self, request, slug: str):
        course = self._course(slug)
        if course is None:
            return _error("Course not found.", status.HTTP_404_NOT_FOUND)
        reviews = list(course.reviews.select_related("student"))
        count = len(reviews)
        buckets = []
        for stars in (5, 4, 3, 2, 1):
            n = sum(1 for review in reviews if review.rating == stars)
            buckets.append(
                {"stars": stars, "count": n, "pct": round(100 * n / count) if count else 0}
            )
        average = course.reviews.aggregate(avg=Avg("rating"))["avg"] or 0
        return Response(
            {
                "reviews": ReviewSerializer(
                    reviews,
                    many=True,
                    context={"request": request},
                ).data,
                "average": round(average, 2),
                "count": count,
                "buckets": buckets,
                "canReview": get_enrollment(request.user, course) is not None,
            }
        )

    def post(self, request, slug: str):
        course = self._course(slug)
        if course is None:
            return _error("Course not found.", status.HTTP_404_NOT_FOUND)
        if get_enrollment(request.user, course) is None:
            return _error(
                "Only enrolled learners can review this course.",
                status.HTTP_403_FORBIDDEN,
            )
        existing = Review.objects.filter(course=course, student=request.user).first()
        serializer = ReviewSerializer(
            existing,
            data=request.data,
            partial=existing is not None,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        review = serializer.save(course=course, student=request.user)
        recompute_course_rating(course)
        if existing is None:
            notify(
                course.instructor,
                f"New {review.rating}-star review on {course.title}.",
                Notification.Types.INFO,
                f"/courses/{course.slug}",
            )
        return Response(
            {"review": ReviewSerializer(review, context={"request": request}).data},
            status=status.HTTP_200_OK if existing else status.HTTP_201_CREATED,
        )


# ---------------------------------------------------- notes and discussions


def _lesson_for(request, lesson_id: int):
    """Return (lesson, error). Requires enrollment or course ownership."""
    lesson = (
        Lesson.objects.select_related("course", "course__instructor")
        .filter(pk=lesson_id)
        .first()
    )
    if lesson is None:
        return None, _error("Lesson not found.", status.HTTP_404_NOT_FOUND)
    if not can_view_course_content(request.user, lesson.course):
        return None, _error("Enroll in this course first.", status.HTTP_403_FORBIDDEN)
    return lesson, None


class LessonNoteView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, lesson_id: int):
        lesson, error = _lesson_for(request, lesson_id)
        if error:
            return error
        note = LessonNote.objects.filter(student=request.user, lesson=lesson).first()
        return Response(
            {"body": note.body if note else "", "updatedAt": note.updated_at if note else None}
        )

    def put(self, request, lesson_id: int):
        lesson, error = _lesson_for(request, lesson_id)
        if error:
            return error
        body = request.data.get("body", "")
        if not isinstance(body, str) or len(body) > 10000:
            return _error("Notes must be text up to 10,000 characters.", status.HTTP_400_BAD_REQUEST)
        note, _ = LessonNote.objects.update_or_create(
            student=request.user,
            lesson=lesson,
            defaults={"body": body},
        )
        return Response({"body": note.body, "updatedAt": note.updated_at})


class LessonDiscussionView(APIView):
    permission_classes = [IsAuthenticated]

    def _context(self, request, lesson: Lesson) -> dict:
        return {
            "request": request,
            "course_instructor_id": lesson.course.instructor_id,
            "manages_course": manages_course(request.user, lesson.course),
        }

    def get(self, request, lesson_id: int):
        lesson, error = _lesson_for(request, lesson_id)
        if error:
            return error
        posts = lesson.posts.select_related("author")
        return Response(
            {
                "posts": DiscussionPostSerializer(
                    posts,
                    many=True,
                    context=self._context(request, lesson),
                ).data
            }
        )

    def post(self, request, lesson_id: int):
        lesson, error = _lesson_for(request, lesson_id)
        if error:
            return error
        body = request.data.get("body")
        if not isinstance(body, str) or not body.strip():
            return _error("Write a message first.", status.HTTP_400_BAD_REQUEST)
        if len(body) > 4000:
            return _error("Posts are limited to 4,000 characters.", status.HTTP_400_BAD_REQUEST)

        parent = None
        parent_id = request.data.get("parentId")
        if parent_id:
            parent = lesson.posts.filter(pk=parent_id, is_removed=False).first()
            if parent is None:
                return _error("The post you replied to no longer exists.", status.HTTP_400_BAD_REQUEST)
            parent = parent.parent or parent  # keep threads one level deep

        post = DiscussionPost.objects.create(
            lesson=lesson,
            author=request.user,
            parent=parent,
            body=body.strip(),
        )
        link = f"/courses/{lesson.course.slug}/learn/{lesson.pk}"
        if parent and parent.author_id != request.user.pk:
            notify(
                parent.author,
                f"{request.user.display_name} replied to your post in {lesson.title}.",
                Notification.Types.INFO,
                link,
            )
        elif parent is None and lesson.course.instructor_id != request.user.pk:
            notify(
                lesson.course.instructor,
                f"New question in {lesson.course.title}: {lesson.title}.",
                Notification.Types.INFO,
                link,
            )
        return Response(
            {"post": DiscussionPostSerializer(post, context=self._context(request, lesson)).data},
            status=status.HTTP_201_CREATED,
        )


class DiscussionPostDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, post_id: int):
        post = (
            DiscussionPost.objects.select_related("lesson__course")
            .filter(pk=post_id)
            .first()
        )
        if post is None:
            return _error("Post not found.", status.HTTP_404_NOT_FOUND)
        is_author = post.author_id == request.user.pk
        if not is_author and not manages_course(request.user, post.lesson.course):
            return _error("You cannot delete this post.", status.HTTP_403_FORBIDDEN)
        if is_author and not post.replies.exists():
            post.delete()
        else:
            post.is_removed = True
            post.save(update_fields=["is_removed"])
            post.flags.filter(status=PostFlag.Status.OPEN).update(
                status=PostFlag.Status.REMOVED
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class DiscussionPostFlagView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, post_id: int):
        post = (
            DiscussionPost.objects.select_related("lesson__course")
            .filter(pk=post_id, is_removed=False)
            .first()
        )
        if post is None:
            return _error("Post not found.", status.HTTP_404_NOT_FOUND)
        if not can_view_course_content(request.user, post.lesson.course):
            return _error("Enroll in this course first.", status.HTTP_403_FORBIDDEN)
        if post.author_id == request.user.pk:
            return _error("You cannot report your own post.", status.HTTP_400_BAD_REQUEST)
        reason = str(request.data.get("reason", ""))[:300]
        PostFlag.objects.get_or_create(
            post=post,
            reporter=request.user,
            defaults={"reason": reason},
        )
        return Response({"ok": True}, status=status.HTTP_201_CREATED)


# ------------------------------------------------------- student dashboard


class StudentDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        enrollments = list(
            Enrollment.objects.filter(student=user)
            .select_related("course", "course__instructor", "student")
            .prefetch_related("course__lessons")
        )
        attempts = QuizAttempt.objects.filter(student=user)
        average_score = attempts.aggregate(avg=Avg("score"))["avg"]
        week_ago = timezone.now() - timedelta(days=7)

        next_lessons = []
        for enrollment in enrollments:
            if enrollment.progress >= 100:
                continue
            done = completed_lesson_ids(enrollment)
            upcoming = next(
                (item for item in enrollment.course.lessons.all() if item.pk not in done),
                None,
            )
            if upcoming:
                next_lessons.append(
                    {
                        "courseSlug": enrollment.course.slug,
                        "courseTitle": enrollment.course.title,
                        "lessonId": str(upcoming.pk),
                        "lessonTitle": upcoming.title,
                        "duration": upcoming.duration_minutes,
                    }
                )

        enrolled_ids = [enrollment.course_id for enrollment in enrollments]
        recommended = (
            _published_courses()
            .exclude(pk__in=enrolled_ids)
            .order_by("-rating", "-enrollment_count")[:3]
        )
        quizzes = list(
            Quiz.objects.filter(is_published=True, course_id__in=enrolled_ids)
            .select_related("course")
            .prefetch_related("questions")
        )
        return Response(
            {
                "stats": {
                    "activeCourses": sum(1 for e in enrollments if e.completed_at is None),
                    "completedCourses": sum(1 for e in enrollments if e.completed_at),
                    "avgQuizScore": round(average_score) if average_score is not None else None,
                    "quizAttempts": attempts.count(),
                    "lessonsThisWeek": LessonProgress.objects.filter(
                        enrollment__student=user,
                        completed_at__gte=week_ago,
                    ).count(),
                    "certificates": Certificate.objects.filter(
                        enrollment__student=user
                    ).count(),
                },
                "enrollments": EnrollmentSerializer(
                    enrollments,
                    many=True,
                    context={"request": request, "strip_content": True},
                ).data,
                "nextLessons": next_lessons,
                "recommended": CourseSerializer(
                    recommended,
                    many=True,
                    context={"request": request, "strip_content": True},
                ).data,
                "quizzes": QuizSummarySerializer(
                    quizzes,
                    many=True,
                    context={"best_scores": _best_scores(user, quizzes)},
                ).data,
            }
        )


# ---------------------------------------------------------- admin: flags


class AdminFlagListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        flags = PostFlag.objects.filter(status=PostFlag.Status.OPEN).select_related(
            "post__author",
            "post__lesson__course",
            "reporter",
        )
        counts = dict(
            PostFlag.objects.filter(status=PostFlag.Status.OPEN)
            .values_list("post_id")
            .annotate(n=Count("id"))
        )
        data = []
        for flag in flags:
            reports = counts.get(flag.post_id, 1)
            data.append(
                {
                    "id": str(flag.pk),
                    "postId": str(flag.post_id),
                    "type": "comment",
                    "courseTitle": flag.post.lesson.course.title,
                    "lessonTitle": flag.post.lesson.title,
                    "excerpt": flag.post.body[:240],
                    "author": flag.post.author.display_name,
                    "reporter": flag.reporter.display_name,
                    "reason": flag.reason,
                    "createdAt": flag.created_at,
                    "severity": "high" if reports >= 3 else "medium" if reports == 2 else "low",
                }
            )
        return Response({"flags": data})


class AdminFlagDetailView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, pk: int):
        flag = PostFlag.objects.select_related("post").filter(pk=pk).first()
        if flag is None:
            return _error("Flag not found.", status.HTTP_404_NOT_FOUND)
        action = request.data.get("action")
        if action == "dismiss":
            flag.status = PostFlag.Status.DISMISSED
            flag.save(update_fields=["status"])
        elif action == "remove":
            flag.post.is_removed = True
            flag.post.save(update_fields=["is_removed"])
            PostFlag.objects.filter(post=flag.post, status=PostFlag.Status.OPEN).update(
                status=PostFlag.Status.REMOVED
            )
        else:
            return _error("action must be 'dismiss' or 'remove'.", status.HTTP_400_BAD_REQUEST)
        return Response({"ok": True})
