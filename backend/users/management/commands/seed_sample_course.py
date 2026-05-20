from django.core.management.base import BaseCommand
from django.db import transaction

from courses.models import Course, Lesson
from users.models import User

SAMPLE_SLUG = "generative-ai-bootcamp"
THUMBNAIL = (
    "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=450&fit=crop"
)
VIDEO = "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"


class Command(BaseCommand):
    help = "Create a published sample course with lessons for local demos."

    @transaction.atomic
    def handle(self, *args, **options):
        instructor = User.objects.filter(email="instructor@learnai.dev").first()
        if not instructor:
            self.stdout.write(self.style.WARNING("Run seed_demo_users first."))
            return

        course, created = Course.objects.update_or_create(
            slug=SAMPLE_SLUG,
            defaults={
                "instructor": instructor,
                "title": "Generative AI Bootcamp",
                "description": (
                    "Hands-on labs covering transformers, prompting, evaluation, "
                    "and safe deployment patterns."
                ),
                "category": "AI Engineering",
                "level": "Intermediate",
                "duration_minutes": 96,
                "thumbnail_url": THUMBNAIL,
                "rating": 4.9,
                "enrollment_count": 12840,
                "price": 89,
                "is_free": False,
                "status": Course.Status.PUBLISHED,
            },
        )

        if course.lessons.count() == 0:
            for i in range(8):
                Lesson.objects.create(
                    course=course,
                    order=i,
                    title=f"Lesson {i + 1}: Core concepts",
                    type=Lesson.LessonType.VIDEO,
                    duration_minutes=12 + i * 3,
                    video_url=VIDEO,
                )

        verb = "Created" if created else "Updated"
        self.stdout.write(
            self.style.SUCCESS(f"{verb} course: {course.slug} ({course.lessons.count()} lessons)"),
        )
