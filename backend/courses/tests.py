from io import StringIO

from django.core.management import call_command
from rest_framework.test import APITestCase

from users.models import Notification, User

from .models import (
    Certificate,
    Course,
    DiscussionPost,
    Enrollment,
    Lesson,
    PostFlag,
    Question,
    Quiz,
)

PASSWORD = "S3cure-pass-123"


def make_user(email, role=User.Roles.STUDENT, name=None):
    return User.objects.create_user(
        email=email,
        display_name=name or email.split("@")[0].title(),
        password=PASSWORD,
        role=role,
    )


def make_course(instructor, slug="intro", status=Course.Status.PUBLISHED, lessons=3):
    course = Course.objects.create(
        instructor=instructor,
        slug=slug,
        title=f"Course {slug}",
        description="A course used in tests.",
        category="Testing",
        level="Beginner",
        status=status,
    )
    for index in range(lessons):
        Lesson.objects.create(
            course=course,
            order=index,
            title=f"Lesson {index + 1}",
            duration_minutes=10,
            video_url="https://example.com/video.mp4",
            content=f"Secret body {index + 1}",
        )
    return course


def make_quiz(course, published=True):
    quiz = Quiz.objects.create(course=course, title="Checkpoint", is_published=published)
    for index in range(4):
        Question.objects.create(
            quiz=quiz,
            order=index,
            text=f"Question {index + 1}?",
            options=["a", "b", "c", "d"],
            correct_index=1,
            explanation="Because b.",
        )
    return quiz


class BaseCase(APITestCase):
    def setUp(self):
        self.instructor = make_user("teach@example.com", User.Roles.INSTRUCTOR)
        self.other_instructor = make_user("other@example.com", User.Roles.INSTRUCTOR)
        self.student = make_user("learner@example.com")
        self.admin = make_user("admin@example.com", User.Roles.ADMIN)
        self.course = make_course(self.instructor)

    def enroll(self, user=None, course=None):
        return Enrollment.objects.create(
            student=user or self.student,
            course=course or self.course,
        )

    def lesson(self, index):
        return list(self.course.lessons.all())[index]


class CatalogTests(BaseCase):
    def test_list_shows_only_published_and_strips_content(self):
        make_course(self.instructor, slug="hidden", status=Course.Status.DRAFT)
        res = self.client.get("/api/courses/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual([c["slug"] for c in res.data], ["intro"])
        self.assertTrue(all(lesson["content"] is None for lesson in res.data[0]["lessons"]))
        self.assertEqual(res.data[0]["instructor"]["email"], "")

    def test_search_filter(self):
        make_course(self.instructor, slug="vision")
        res = self.client.get("/api/courses/?q=vision")
        self.assertEqual([c["slug"] for c in res.data], ["vision"])

    def test_draft_detail_hidden_from_public_but_visible_to_owner_and_admin(self):
        draft = make_course(self.instructor, slug="draft", status=Course.Status.DRAFT)
        url = f"/api/courses/{draft.slug}/"
        self.assertEqual(self.client.get(url).status_code, 404)
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get(url).status_code, 404)
        self.client.force_authenticate(self.other_instructor)
        self.assertEqual(self.client.get(url).status_code, 404)
        self.client.force_authenticate(self.instructor)
        self.assertEqual(self.client.get(url).status_code, 200)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(url).status_code, 200)

    def test_only_preview_lesson_content_is_public(self):
        res = self.client.get("/api/courses/intro/")
        lessons = res.data["lessons"]
        self.assertEqual(lessons[0]["content"], "Secret body 1")
        self.assertTrue(lessons[0]["isPreview"])
        self.assertIsNone(lessons[1]["content"])
        self.assertIsNone(lessons[1]["videoUrl"])
        self.assertTrue(lessons[1]["isLocked"])
        self.assertFalse(res.data["isEnrolled"])

    def test_enrolled_student_gets_content_and_sequential_locks(self):
        self.enroll()
        self.client.force_authenticate(self.student)
        res = self.client.get("/api/courses/intro/")
        lessons = res.data["lessons"]
        self.assertTrue(res.data["isEnrolled"])
        self.assertEqual(lessons[1]["content"], "Secret body 2")
        self.assertFalse(lessons[0]["isLocked"])
        self.assertTrue(lessons[1]["isLocked"])

    def test_owner_sees_everything_unlocked(self):
        self.client.force_authenticate(self.instructor)
        res = self.client.get("/api/courses/intro/")
        self.assertTrue(all(not lesson["isLocked"] for lesson in res.data["lessons"]))
        self.assertEqual(res.data["lessons"][2]["content"], "Secret body 3")


class EnrollmentTests(BaseCase):
    def test_enroll_is_idempotent_and_counts_once(self):
        self.client.force_authenticate(self.student)
        first = self.client.post("/api/enrollments/", {"courseSlug": "intro"}, format="json")
        self.assertEqual(first.status_code, 201, first.data)
        second = self.client.post("/api/enrollments/", {"courseSlug": "intro"}, format="json")
        self.assertEqual(second.status_code, 200)
        self.course.refresh_from_db()
        self.assertEqual(self.course.enrollment_count, 1)
        self.assertTrue(Notification.objects.filter(user=self.instructor).exists())

    def test_cannot_enroll_in_draft_or_as_instructor_or_anonymous(self):
        make_course(self.instructor, slug="draft", status=Course.Status.DRAFT)
        anonymous = self.client.post("/api/enrollments/", {"courseSlug": "intro"}, format="json")
        self.assertEqual(anonymous.status_code, 401)
        self.client.force_authenticate(self.student)
        draft = self.client.post("/api/enrollments/", {"courseSlug": "draft"}, format="json")
        self.assertEqual(draft.status_code, 404)
        self.client.force_authenticate(self.other_instructor)
        res = self.client.post("/api/enrollments/", {"courseSlug": "intro"}, format="json")
        self.assertEqual(res.status_code, 403)

    def test_progress_is_sequential_and_issues_certificate(self):
        self.client.force_authenticate(self.student)
        url = "/api/courses/intro/lessons/{}/complete/"

        not_enrolled = self.client.post(url.format(self.lesson(0).pk))
        self.assertEqual(not_enrolled.status_code, 403)

        self.enroll()
        skipped = self.client.post(url.format(self.lesson(1).pk))
        self.assertEqual(skipped.status_code, 400)

        first = self.client.post(url.format(self.lesson(0).pk))
        self.assertEqual(first.status_code, 200, first.data)
        self.assertEqual(first.data["enrollment"]["progress"], 33)
        self.assertFalse(first.data["course"]["lessons"][1]["isLocked"])

        # Repeating a completion does not double count.
        self.client.post(url.format(self.lesson(0).pk))
        self.client.post(url.format(self.lesson(1).pk))
        last = self.client.post(url.format(self.lesson(2).pk))
        self.assertEqual(last.data["enrollment"]["progress"], 100)
        self.assertIsNotNone(last.data["enrollment"]["completedAt"])
        self.assertEqual(Certificate.objects.count(), 1)

        mine = self.client.get("/api/certificates/me/")
        self.assertEqual(len(mine.data["certificates"]), 1)
        code = mine.data["certificates"][0]["code"]
        self.client.force_authenticate(None)
        public = self.client.get(f"/api/certificates/{code}/")
        self.assertEqual(public.status_code, 200)
        self.assertEqual(public.data["certificate"]["courseTitle"], self.course.title)
        self.assertEqual(self.client.get("/api/certificates/nope/").status_code, 404)

    def test_lesson_from_another_course_is_rejected(self):
        other = make_course(self.instructor, slug="other")
        self.enroll()
        self.client.force_authenticate(self.student)
        res = self.client.post(
            f"/api/courses/intro/lessons/{other.lessons.first().pk}/complete/"
        )
        self.assertEqual(res.status_code, 404)

    def test_my_enrollments_and_dashboard(self):
        make_course(self.instructor, slug="second")
        self.enroll()
        self.client.force_authenticate(self.student)
        res = self.client.get("/api/enrollments/me/")
        self.assertEqual(len(res.data), 1)
        dash = self.client.get("/api/student/dashboard/")
        self.assertEqual(dash.status_code, 200)
        self.assertEqual(dash.data["stats"]["activeCourses"], 1)
        self.assertEqual(dash.data["nextLessons"][0]["lessonTitle"], "Lesson 1")
        self.assertEqual([c["slug"] for c in dash.data["recommended"]], ["second"])
        self.assertIsNone(dash.data["stats"]["avgQuizScore"])


class QuizTests(BaseCase):
    def setUp(self):
        super().setUp()
        self.quiz = make_quiz(self.course)

    def test_quiz_requires_enrollment_and_hides_answers(self):
        self.client.force_authenticate(self.student)
        url = f"/api/quizzes/{self.quiz.pk}/"
        self.assertEqual(self.client.get(url).status_code, 403)
        self.enroll()
        res = self.client.get(url)
        self.assertEqual(res.status_code, 200)
        question = res.data["quiz"]["questions"][0]
        self.assertNotIn("correctIndex", question)
        self.assertNotIn("explanation", question)

    def test_unpublished_quiz_hidden_from_learners(self):
        self.quiz.is_published = False
        self.quiz.save()
        self.enroll()
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get(f"/api/quizzes/{self.quiz.pk}/").status_code, 404)
        self.client.force_authenticate(self.instructor)
        self.assertEqual(self.client.get(f"/api/quizzes/{self.quiz.pk}/").status_code, 200)

    def test_submit_grades_server_side(self):
        self.enroll()
        self.client.force_authenticate(self.student)
        res = self.client.post(
            f"/api/quizzes/{self.quiz.pk}/submit/",
            {"answers": [1, 1, 0]},  # third wrong, fourth unanswered
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["attempt"]["score"], 50)
        self.assertFalse(res.data["attempt"]["passed"])
        self.assertEqual(res.data["review"][3]["picked"], -1)
        self.assertEqual(res.data["review"][0]["correctIndex"], 1)

        perfect = self.client.post(
            f"/api/quizzes/{self.quiz.pk}/submit/",
            {"answers": [1, 1, 1, 1]},
            format="json",
        )
        self.assertTrue(perfect.data["attempt"]["passed"])

        listing = self.client.get("/api/quizzes/")
        self.assertEqual(listing.data["quizzes"][0]["bestScore"], 100)
        dash = self.client.get("/api/student/dashboard/")
        self.assertEqual(dash.data["stats"]["avgQuizScore"], 75)

    def test_submit_rejects_bad_payload(self):
        self.enroll()
        self.client.force_authenticate(self.student)
        res = self.client.post(
            f"/api/quizzes/{self.quiz.pk}/submit/",
            {"answers": "1,1"},
            format="json",
        )
        self.assertEqual(res.status_code, 400)


class ReviewTests(BaseCase):
    def test_only_enrolled_can_review_and_rating_updates(self):
        self.client.force_authenticate(self.student)
        url = "/api/courses/intro/reviews/"
        denied = self.client.post(url, {"rating": 5}, format="json")
        self.assertEqual(denied.status_code, 403)

        self.enroll()
        created = self.client.post(
            url,
            {"rating": 4, "title": "Good", "body": "Liked it"},
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.data)
        invalid = self.client.post(url, {"rating": 9}, format="json")
        self.assertEqual(invalid.status_code, 400)
        updated = self.client.post(url, {"rating": 2}, format="json")
        self.assertEqual(updated.status_code, 200)

        self.course.refresh_from_db()
        self.assertEqual(float(self.course.rating), 2.0)

        self.client.force_authenticate(None)
        listing = self.client.get(url)
        self.assertEqual(listing.data["count"], 1)
        self.assertEqual(listing.data["buckets"][3], {"stars": 2, "count": 1, "pct": 100})
        self.assertFalse(listing.data["canReview"])


class NotesAndDiscussionTests(BaseCase):
    def test_notes_are_private_and_require_access(self):
        lesson = self.lesson(0)
        url = f"/api/lessons/{lesson.pk}/note/"
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get(url).status_code, 403)
        self.enroll()
        self.assertEqual(self.client.get(url).data["body"], "")
        self.client.put(url, {"body": "my note"}, format="json")
        self.assertEqual(self.client.get(url).data["body"], "my note")

        classmate = make_user("mate@example.com")
        self.enroll(classmate)
        self.client.force_authenticate(classmate)
        self.assertEqual(self.client.get(url).data["body"], "")

    def test_discussion_reply_flag_and_moderation(self):
        lesson = self.lesson(0)
        url = f"/api/lessons/{lesson.pk}/discussion/"
        classmate = make_user("mate@example.com")
        self.enroll()
        self.enroll(classmate)

        outsider = make_user("out@example.com")
        self.client.force_authenticate(outsider)
        self.assertEqual(self.client.get(url).status_code, 403)

        self.client.force_authenticate(self.student)
        empty = self.client.post(url, {"body": "   "}, format="json")
        self.assertEqual(empty.status_code, 400)
        post = self.client.post(url, {"body": "Question?"}, format="json")
        self.assertEqual(post.status_code, 201, post.data)
        post_id = post.data["post"]["id"]
        self.assertTrue(Notification.objects.filter(user=self.instructor).exists())

        self.client.force_authenticate(self.instructor)
        reply = self.client.post(url, {"body": "Answer.", "parentId": post_id}, format="json")
        self.assertEqual(reply.status_code, 201)
        self.assertTrue(reply.data["post"]["isInstructor"])
        self.assertEqual(reply.data["post"]["parentId"], post_id)
        self.assertTrue(Notification.objects.filter(user=self.student).exists())

        # Own post cannot be flagged; a classmate can flag it once.
        self.client.force_authenticate(self.student)
        own = self.client.post(f"/api/discussion/{post_id}/flag/", {}, format="json")
        self.assertEqual(own.status_code, 400)
        self.client.force_authenticate(classmate)
        for _ in range(2):
            flagged = self.client.post(
                f"/api/discussion/{post_id}/flag/",
                {"reason": "spam"},
                format="json",
            )
            self.assertEqual(flagged.status_code, 201)
        self.assertEqual(PostFlag.objects.count(), 1)
        # A classmate cannot delete someone else's post.
        self.assertEqual(self.client.delete(f"/api/discussion/{post_id}/").status_code, 403)

        self.assertEqual(self.client.get("/api/admin/flags/").status_code, 403)
        self.client.force_authenticate(self.admin)
        flags = self.client.get("/api/admin/flags/")
        self.assertEqual(len(flags.data["flags"]), 1)
        self.assertEqual(flags.data["flags"][0]["postId"], str(post_id))
        flag_id = flags.data["flags"][0]["id"]
        removed = self.client.patch(
            f"/api/admin/flags/{flag_id}/",
            {"action": "remove"},
            format="json",
        )
        self.assertEqual(removed.status_code, 200)
        self.assertTrue(DiscussionPost.objects.get(pk=post_id).is_removed)
        self.assertEqual(len(self.client.get("/api/admin/flags/").data["flags"]), 0)

        self.client.force_authenticate(self.student)
        posts = self.client.get(url).data["posts"]
        self.assertEqual(len(posts), 2)
        self.assertNotEqual(posts[0]["body"], "Question?")


class InstructorCourseTests(BaseCase):
    def payload(self, **overrides):
        data = {
            "title": "New course",
            "slug": "new-course",
            "description": "A brand new course.",
            "category": "AI",
            "level": "Beginner",
            "price": 20,
            "isFree": False,
            "status": "draft",
        }
        data.update(overrides)
        return data

    def test_students_cannot_use_instructor_api(self):
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get("/api/instructor/courses/").status_code, 403)
        res = self.client.post("/api/instructor/courses/", self.payload(), format="json")
        self.assertEqual(res.status_code, 403)

    def test_create_requires_lessons_before_publishing(self):
        self.client.force_authenticate(self.instructor)
        blocked = self.client.post(
            "/api/instructor/courses/",
            self.payload(status="published"),
            format="json",
        )
        self.assertEqual(blocked.status_code, 400)
        created = self.client.post("/api/instructor/courses/", self.payload(), format="json")
        self.assertEqual(created.status_code, 201, created.data)
        still_blocked = self.client.patch(
            "/api/instructor/courses/new-course/",
            {"status": "published"},
            format="json",
        )
        self.assertEqual(still_blocked.status_code, 400)

        lesson = self.client.post(
            "/api/instructor/courses/new-course/lessons/",
            {"title": "Welcome", "duration": 7, "content": "Hello"},
            format="json",
        )
        self.assertEqual(lesson.status_code, 201, lesson.data)
        published = self.client.patch(
            "/api/instructor/courses/new-course/",
            {"status": "published"},
            format="json",
        )
        self.assertEqual(published.status_code, 200, published.data)
        self.assertEqual(published.data["duration"], 7)

    def test_free_course_forces_zero_price_and_duplicate_slug_rejected(self):
        self.client.force_authenticate(self.instructor)
        res = self.client.post(
            "/api/instructor/courses/",
            self.payload(isFree=True, price=50),
            format="json",
        )
        self.assertEqual(res.data["price"], 0)
        dup = self.client.post(
            "/api/instructor/courses/",
            self.payload(slug="intro"),
            format="json",
        )
        self.assertEqual(dup.status_code, 400)

    def test_ownership_is_enforced(self):
        self.client.force_authenticate(self.other_instructor)
        self.assertEqual(self.client.get("/api/instructor/courses/").data, [])
        self.assertEqual(self.client.get("/api/instructor/courses/intro/").status_code, 404)
        patch = self.client.patch(
            "/api/instructor/courses/intro/",
            {"title": "Hijacked"},
            format="json",
        )
        self.assertEqual(patch.status_code, 404)
        lesson = self.client.patch(
            f"/api/instructor/lessons/{self.lesson(0).pk}/",
            {"title": "Hijacked"},
            format="json",
        )
        self.assertEqual(lesson.status_code, 404)
        self.client.force_authenticate(self.admin)
        self.assertEqual(len(self.client.get("/api/instructor/courses/").data), 1)

    def test_lesson_crud_reorder_and_progress_recalculation(self):
        enrollment = self.enroll()
        self.client.force_authenticate(self.student)
        for index in range(3):
            self.client.post(f"/api/courses/intro/lessons/{self.lesson(index).pk}/complete/")
        enrollment.refresh_from_db()
        self.assertEqual(enrollment.progress, 100)

        self.client.force_authenticate(self.instructor)
        added = self.client.post(
            "/api/instructor/courses/intro/lessons/",
            {"title": "Bonus", "duration": 5},
            format="json",
        )
        self.assertEqual(added.status_code, 201)
        enrollment.refresh_from_db()
        self.assertEqual(enrollment.progress, 75)
        self.assertIsNotNone(enrollment.completed_at)  # completion is sticky
        self.course.refresh_from_db()
        self.assertEqual(self.course.duration_minutes, 35)

        ids = [str(lesson.pk) for lesson in self.course.lessons.all()]
        bad = self.client.post(
            "/api/instructor/courses/intro/lessons/reorder/",
            {"order": ids[:2]},
            format="json",
        )
        self.assertEqual(bad.status_code, 400)
        reordered = self.client.post(
            "/api/instructor/courses/intro/lessons/reorder/",
            {"order": list(reversed(ids))},
            format="json",
        )
        self.assertEqual([l["id"] for l in reordered.data["lessons"]], list(reversed(ids)))

        deleted = self.client.delete(f"/api/instructor/lessons/{added.data['lesson']['id']}/")
        self.assertEqual(deleted.status_code, 204)
        enrollment.refresh_from_db()
        self.assertEqual(enrollment.progress, 100)

    def test_delete_rules(self):
        self.enroll()
        self.client.force_authenticate(self.instructor)
        blocked = self.client.delete("/api/instructor/courses/intro/")
        self.assertEqual(blocked.status_code, 409)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.delete("/api/instructor/courses/intro/").status_code, 204)

    def test_quiz_builder(self):
        self.client.force_authenticate(self.instructor)
        question = {
            "question": "2 + 2?",
            "options": ["3", "4"],
            "correctIndex": 1,
            "explanation": "Maths.",
        }
        invalid = self.client.post(
            "/api/instructor/courses/intro/quizzes/",
            {"title": "Bad", "questions": [{**question, "correctIndex": 5}]},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)
        created = self.client.post(
            "/api/instructor/courses/intro/quizzes/",
            {"title": "Maths", "timeLimit": 120, "questions": [question]},
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.data)
        quiz_id = created.data["quiz"]["id"]
        self.assertEqual(created.data["quiz"]["questions"][0]["correctIndex"], 1)

        updated = self.client.put(
            f"/api/instructor/quizzes/{quiz_id}/",
            {"title": "Maths 2", "questions": [question, question]},
            format="json",
        )
        self.assertEqual(updated.status_code, 200, updated.data)
        self.assertEqual(updated.data["quiz"]["questionCount"], 2)

        self.client.force_authenticate(self.other_instructor)
        self.assertEqual(self.client.get(f"/api/instructor/quizzes/{quiz_id}/").status_code, 404)
        self.client.force_authenticate(self.instructor)
        self.assertEqual(self.client.delete(f"/api/instructor/quizzes/{quiz_id}/").status_code, 204)

    def test_stats(self):
        self.enroll()
        self.client.force_authenticate(self.instructor)
        res = self.client.get("/api/instructor/stats/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["totalStudents"], 1)
        self.assertEqual(len(res.data["enrollmentTrend"]), 6)
        self.assertEqual(res.data["enrollmentTrend"][-1]["students"], 1)
        self.assertEqual(res.data["completion"][0]["students"], 1)


class SeedTests(APITestCase):
    def test_seed_demo_is_idempotent(self):
        call_command("seed_demo", stdout=StringIO())
        call_command("seed_demo", stdout=StringIO())
        self.assertEqual(Course.objects.count(), 6)
        self.assertEqual(Quiz.objects.count(), 2)
        flagship = Course.objects.get(slug="generative-ai-bootcamp")
        self.assertEqual(flagship.lessons.count(), 6)
        self.assertEqual(flagship.enrollment_count, flagship.enrollments.count())
        self.assertGreater(flagship.rating, 4)
        student = User.objects.get(email="student@learnai.dev")
        self.assertEqual(Enrollment.objects.filter(student=student).count(), 2)
