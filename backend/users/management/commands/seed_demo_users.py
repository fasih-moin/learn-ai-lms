from django.core.management.base import BaseCommand

from users.models import User

DEMO_USERS = [
    {
        "email": "student@learnai.dev",
        "display_name": "Alex Morgan",
        "role": User.Roles.STUDENT,
        "password": "password123",
    },
    {
        "email": "instructor@learnai.dev",
        "display_name": "Jordan Lee",
        "role": User.Roles.INSTRUCTOR,
        "password": "password123",
    },
    {
        "email": "admin@learnai.dev",
        "display_name": "Sam Rivera",
        "role": User.Roles.ADMIN,
        "password": "password123",
    },
]


class Command(BaseCommand):
    help = "Create demo accounts used by the LearnAI UI (password: password123)."

    def handle(self, *args, **options):
        for entry in DEMO_USERS:
            email = entry["email"].lower()
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "display_name": entry["display_name"],
                    "role": entry["role"],
                },
            )
            if not created:
                user.display_name = entry["display_name"]
                user.role = entry["role"]
            user.set_password(entry["password"])
            user.is_active = True
            if entry["role"] == User.Roles.ADMIN:
                user.is_staff = True
                user.is_superuser = True
            user.save()
            status = "created" if created else "updated"
            self.stdout.write(self.style.SUCCESS(f"{status}: {email} ({entry['role']})"))
