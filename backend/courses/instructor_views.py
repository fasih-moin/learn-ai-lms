from datetime import timedelta

from django.db import transaction
from django.db.models import Avg, Count, Max
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework import status
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from users.models import User

from .instructor_serializers import (
    InstructorCourseDetailSerializer,
    InstructorCourseWriteSerializer,
    InstructorLessonSerializer,
    InstructorQuizSerializer,
)
from .models import Course, Enrollment, Lesson, Quiz, Review
from .permissions import IsCourseOwnerOrAdmin, IsInstructorOrAdmin
from .progress import recompute_course_duration, recompute_course_enrollments


def _error(message: str, code: int) -> Response:
    return Response({"error": message}, status=code)


def managed_courses(user):
    """Courses the user may manage: their own, or everything for admins."""
    qs = Course.objects.select_related("instructor").prefetch_related("lessons")
    if getattr(user, "role", None) == User.Roles.ADMIN:
        return qs
    return qs.filter(instructor=user)


class InstructorCourseQuerysetMixin:
    def get_queryset(self):
        return managed_courses(self.request.user)


class InstructorCourseListCreateView(InstructorCourseQuerysetMixin, ListCreateAPIView):
    permission_classes = [IsInstructorOrAdmin]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return InstructorCourseWriteSerializer
        return InstructorCourseDetailSerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        if self.request.method == "GET":
            context["strip_content"] = True
        return context

    def list(self, request, *args, **kwargs):
        # Lists stay light: no lesson bodies.
        from .serializers import CourseSerializer

        data = CourseSerializer(
            self.get_queryset(),
            many=True,
            context={"request": request, "strip_content": True, "manages_course": True},
        ).data
        return Response(data)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        course = serializer.save()
        output = InstructorCourseDetailSerializer(course, context={"request": request})
        return Response(output.data, status=status.HTTP_201_CREATED)


class InstructorCourseDetailView(
    InstructorCourseQuerysetMixin,
    RetrieveUpdateDestroyAPIView,
):
    permission_classes = [IsInstructorOrAdmin, IsCourseOwnerOrAdmin]
    lookup_field = "slug"

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return InstructorCourseWriteSerializer
        return InstructorCourseDetailSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        course = serializer.save()
        output = InstructorCourseDetailSerializer(course, context={"request": request})
        return Response(output.data)

    def destroy(self, request, *args, **kwargs):
        course = self.get_object()
        is_admin = request.user.role == User.Roles.ADMIN
        if not is_admin and course.enrollments.exists():
            return _error(
                "This course has enrolled learners. Unpublish it instead, "
                "or ask an admin to remove it.",
                status.HTTP_409_CONFLICT,
            )
        course.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ------------------------------------------------------------------ lessons


class _ManagedCourseMixin:
    permission_classes = [IsInstructorOrAdmin]

    def get_course(self, slug: str):
        return managed_courses(self.request.user).filter(slug=slug).first()


class InstructorLessonListCreateView(_ManagedCourseMixin, APIView):
    def get(self, request, slug: str):
        course = self.get_course(slug)
        if course is None:
            return _error("Course not found.", status.HTTP_404_NOT_FOUND)
        return Response(
            {"lessons": InstructorLessonSerializer(course.lessons.all(), many=True).data}
        )

    def post(self, request, slug: str):
        course = self.get_course(slug)
        if course is None:
            return _error("Course not found.", status.HTTP_404_NOT_FOUND)
        serializer = InstructorLessonSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        last = course.lessons.aggregate(last=Max("order"))["last"]
        lesson = serializer.save(course=course, order=0 if last is None else last + 1)
        recompute_course_duration(course)
        recompute_course_enrollments(course)
        return Response(
            {"lesson": InstructorLessonSerializer(lesson).data},
            status=status.HTTP_201_CREATED,
        )


class InstructorLessonReorderView(_ManagedCourseMixin, APIView):
    """`{"order": ["12", "9", "10"]}` — every lesson id of the course, in order."""

    @transaction.atomic
    def post(self, request, slug: str):
        course = self.get_course(slug)
        if course is None:
            return _error("Course not found.", status.HTTP_404_NOT_FOUND)
        wanted = [str(item) for item in request.data.get("order", [])]
        lessons = {str(lesson.pk): lesson for lesson in course.lessons.all()}
        if sorted(wanted) != sorted(lessons):
            return _error(
                "order must list every lesson of this course exactly once.",
                status.HTTP_400_BAD_REQUEST,
            )
        for index, lesson_id in enumerate(wanted):
            Lesson.objects.filter(pk=lessons[lesson_id].pk).update(order=index)
        ordered = Lesson.objects.filter(course=course)
        return Response({"lessons": InstructorLessonSerializer(ordered, many=True).data})


class InstructorLessonDetailView(APIView):
    permission_classes = [IsInstructorOrAdmin]

    def _lesson(self, request, pk: int):
        return (
            Lesson.objects.select_related("course")
            .filter(pk=pk, course__in=managed_courses(request.user))
            .first()
        )

    def patch(self, request, pk: int):
        lesson = self._lesson(request, pk)
        if lesson is None:
            return _error("Lesson not found.", status.HTTP_404_NOT_FOUND)
        serializer = InstructorLessonSerializer(lesson, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        recompute_course_duration(lesson.course)
        return Response({"lesson": serializer.data})

    def delete(self, request, pk: int):
        lesson = self._lesson(request, pk)
        if lesson is None:
            return _error("Lesson not found.", status.HTTP_404_NOT_FOUND)
        course = lesson.course
        if course.status == Course.Status.PUBLISHED and course.lessons.count() <= 1:
            return _error(
                "A published course needs at least one lesson. Unpublish it first.",
                status.HTTP_409_CONFLICT,
            )
        lesson.delete()
        recompute_course_duration(course)
        recompute_course_enrollments(course)
        return Response(status=status.HTTP_204_NO_CONTENT)


# ------------------------------------------------------------------ quizzes


class InstructorQuizListCreateView(_ManagedCourseMixin, APIView):
    def get(self, request, slug: str):
        course = self.get_course(slug)
        if course is None:
            return _error("Course not found.", status.HTTP_404_NOT_FOUND)
        quizzes = course.quizzes.prefetch_related("questions")
        return Response({"quizzes": InstructorQuizSerializer(quizzes, many=True).data})

    def post(self, request, slug: str):
        course = self.get_course(slug)
        if course is None:
            return _error("Course not found.", status.HTTP_404_NOT_FOUND)
        serializer = InstructorQuizSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        quiz = serializer.save(course=course)
        return Response(
            {"quiz": InstructorQuizSerializer(quiz).data},
            status=status.HTTP_201_CREATED,
        )


class InstructorQuizDetailView(APIView):
    permission_classes = [IsInstructorOrAdmin]

    def _quiz(self, request, pk: int):
        return (
            Quiz.objects.select_related("course")
            .prefetch_related("questions")
            .filter(pk=pk, course__in=managed_courses(request.user))
            .first()
        )

    def get(self, request, pk: int):
        quiz = self._quiz(request, pk)
        if quiz is None:
            return _error("Quiz not found.", status.HTTP_404_NOT_FOUND)
        return Response({"quiz": InstructorQuizSerializer(quiz).data})

    def put(self, request, pk: int):
        quiz = self._quiz(request, pk)
        if quiz is None:
            return _error("Quiz not found.", status.HTTP_404_NOT_FOUND)
        serializer = InstructorQuizSerializer(quiz, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        quiz = serializer.save()
        quiz = self._quiz(request, quiz.pk)  # drop stale prefetch cache
        return Response({"quiz": InstructorQuizSerializer(quiz).data})

    def delete(self, request, pk: int):
        quiz = self._quiz(request, pk)
        if quiz is None:
            return _error("Quiz not found.", status.HTTP_404_NOT_FOUND)
        quiz.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# -------------------------------------------------------------------- stats


class InstructorStatsView(APIView):
    """Real numbers for the instructor dashboard and analytics pages."""

    permission_classes = [IsInstructorOrAdmin]

    def get(self, request):
        courses = Course.objects.filter(instructor=request.user)
        enrollments = Enrollment.objects.filter(course__in=courses)
        now = timezone.now()

        # New enrollments per month, last six months (oldest first).
        first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        months = []
        cursor = first_of_month
        for _ in range(6):
            months.append(cursor)
            cursor = (cursor - timedelta(days=1)).replace(day=1)
        months.reverse()
        by_month = {
            row["month"].date(): row["n"]
            for row in enrollments.filter(enrolled_at__gte=months[0])
            .annotate(month=TruncMonth("enrolled_at"))
            .values("month")
            .annotate(n=Count("id"))
        }
        trend = [
            {"month": month.strftime("%b"), "students": by_month.get(month.date(), 0)}
            for month in months
        ]

        completion = []
        for course in courses.annotate(
            n=Count("enrollments"),
            avg_progress=Avg("enrollments__progress"),
        ).order_by("-n")[:8]:
            completion.append(
                {
                    "label": course.title if len(course.title) <= 22 else f"{course.title[:20]}…",
                    "rate": round(course.avg_progress or 0),
                    "students": course.n,
                }
            )

        activity = []
        for enrollment in enrollments.select_related("student", "course").order_by(
            "-enrolled_at"
        )[:6]:
            activity.append(
                {
                    "id": f"enr-{enrollment.pk}",
                    "message": f"{enrollment.student.display_name} enrolled in "
                    f"{enrollment.course.title}",
                    "time": enrollment.enrolled_at,
                }
            )
        for review in (
            Review.objects.filter(course__in=courses)
            .select_related("student", "course")
            .order_by("-created_at")[:6]
        ):
            activity.append(
                {
                    "id": f"rev-{review.pk}",
                    "message": f"{review.student.display_name} left a {review.rating}-star "
                    f"review on {review.course.title}",
                    "time": review.created_at,
                }
            )
        activity.sort(key=lambda item: item["time"], reverse=True)

        rated = courses.filter(rating__gt=0).aggregate(avg=Avg("rating"))["avg"]
        return Response(
            {
                "totalStudents": enrollments.values("student_id").distinct().count(),
                "totalEnrollments": enrollments.count(),
                "completedEnrollments": enrollments.filter(completed_at__isnull=False).count(),
                "publishedCourses": courses.filter(status=Course.Status.PUBLISHED).count(),
                "draftCourses": courses.filter(status=Course.Status.DRAFT).count(),
                "avgRating": round(float(rated), 2) if rated else None,
                "enrollmentTrend": trend,
                "completion": completion,
                "recentActivity": activity[:8],
            }
        )
