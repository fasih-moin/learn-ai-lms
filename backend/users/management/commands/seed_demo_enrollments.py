from django.core.management.base import BaseCommand

from courses.models import Course, Enrollment
from users.models import User


class Command(BaseCommand):
    help = "Enroll demo student in the first published course (if any)."

    def handle(self, *args, **options):
        student = User.objects.filter(email="student@learnai.dev").first()
        if not student:
            self.stdout.write(self.style.WARNING("Run seed_demo_users first."))
            return

        course = Course.objects.filter(status=Course.Status.PUBLISHED).first()
        if not course:
            self.stdout.write(self.style.WARNING("No published courses in the database."))
            return

        enrollment, created = Enrollment.objects.get_or_create(
            student=student,
            course=course,
        )
        verb = "Created" if created else "Already enrolled"
        self.stdout.write(
            self.style.SUCCESS(f"{verb}: {student.email} → {course.slug}"),
        )
