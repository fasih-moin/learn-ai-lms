from django.core.management.base import BaseCommand

from courses.demo_data import INSTRUCTORS, LEARNERS
from users.models import User

DEMO_PASSWORD = "password123"

DEMO_USERS = [
    {
        "email": "student@learnai.dev",
        "display_name": "Alex Morgan",
        "role": User.Roles.STUDENT,
        "headline": "Product-minded learner",
        "bio": "Building practical AI skills for work.",
    },
    *[{**entry, "role": User.Roles.INSTRUCTOR} for entry in INSTRUCTORS],
    {
        "email": "admin@learnai.dev",
        "display_name": "Sam Rivera",
        "role": User.Roles.ADMIN,
    },
    *[{**entry, "role": User.Roles.STUDENT} for entry in LEARNERS],
]


class Command(BaseCommand):
    help = "Create demo accounts used by the LearnAI UI (password: password123)."

    def handle(self, *args, **options):
        for entry in DEMO_USERS:
            email = entry["email"].lower()
            user, created = User.objects.get_or_create(
                email=email,
                defaults={"display_name": entry["display_name"], "role": entry["role"]},
            )
            user.display_name = entry["display_name"]
            user.role = entry["role"]
            user.headline = entry.get("headline", user.headline)
            user.bio = entry.get("bio", user.bio)
            user.set_password(DEMO_PASSWORD)
            user.is_active = True
            is_admin = entry["role"] == User.Roles.ADMIN
            user.is_staff = is_admin
            user.is_superuser = is_admin
            user.save()
            verb = "created" if created else "updated"
            self.stdout.write(self.style.SUCCESS(f"{verb}: {email} ({entry['role']})"))
