from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Count

from courses.demo_data import REVIEWS
from courses.models import Course, DiscussionPost, Enrollment, Review
from courses.progress import (
    mark_lesson_complete,
    recompute_course_rating,
    recompute_enrollment_progress,
)
from users.models import User


class Command(BaseCommand):
    help = "Seed demo enrollments, progress, reviews, and a sample discussion."

    @transaction.atomic
    def handle(self, *args, **options):
        student = User.objects.filter(email="student@learnai.dev").first()
        if not student:
            self.stdout.write(self.style.WARNING("Run seed_demo_users first."))
            return
        if not Course.objects.filter(status=Course.Status.PUBLISHED).exists():
            self.stdout.write(self.style.WARNING("Run seed_sample_course first."))
            return

        # Demo student: two courses in progress.
        for slug, lessons_done in (("generative-ai-bootcamp", 2), ("ml-foundations", 1)):
            course = Course.objects.filter(slug=slug).first()
            if not course:
                continue
            enrollment, created = Enrollment.objects.get_or_create(
                student=student,
                course=course,
            )
            if created:
                for lesson in list(course.lessons.all())[:lessons_done]:
                    mark_lesson_complete(enrollment, lesson)
            recompute_enrollment_progress(enrollment)
            self.stdout.write(
                self.style.SUCCESS(f"{student.email} -> {slug} ({enrollment.progress}%)")
            )

        # Other learners: enrolled wherever they reviewed, fully complete.
        for slug, email, rating, title, body in REVIEWS:
            course = Course.objects.filter(slug=slug).first()
            learner = User.objects.filter(email=email).first()
            if not course or not learner:
                continue
            enrollment, created = Enrollment.objects.get_or_create(
                student=learner,
                course=course,
            )
            if created:
                for lesson in course.lessons.all():
                    mark_lesson_complete(enrollment, lesson)
            Review.objects.update_or_create(
                course=course,
                student=learner,
                defaults={"rating": rating, "title": title, "body": body},
            )

        # A starter thread on the first lesson of the flagship course.
        flagship = Course.objects.filter(slug="generative-ai-bootcamp").first()
        learner = User.objects.filter(email="jamie@learnai.dev").first()
        if flagship and learner:
            first_lesson = flagship.lessons.first()
            if first_lesson and not first_lesson.posts.exists():
                question = DiscussionPost.objects.create(
                    lesson=first_lesson,
                    author=learner,
                    body="Could we get a worked example of how context windows "
                    "limit long documents?",
                )
                DiscussionPost.objects.create(
                    lesson=first_lesson,
                    author=flagship.instructor,
                    parent=question,
                    body="Yes — the retrieval lesson walks through chunking a long "
                    "report so it fits. I will add a notebook to that lesson too.",
                )

        # Counters and ratings reflect real rows.
        for course in Course.objects.annotate(n=Count("enrollments")):
            Course.objects.filter(pk=course.pk).update(enrollment_count=course.n)
            recompute_course_rating(course)

        self.stdout.write(self.style.SUCCESS("Demo enrollments, reviews, and discussion ready."))
