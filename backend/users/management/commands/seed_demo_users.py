import os

from django.core.management.base import BaseCommand, CommandError
from django.db import connection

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
    help = (
        "Create demo accounts used by the LearnAI UI (password: password123 on "
        "SQLite; on any other database set DEMO_SEED_PASSWORD)."
    )

    def handle(self, *args, **options):
        password = _demo_password()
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
            user.set_password(password)
            user.is_active = True
            is_admin = entry["role"] == User.Roles.ADMIN
            user.is_staff = is_admin
            user.is_superuser = is_admin
            user.save()
            verb = "created" if created else "updated"
            self.stdout.write(self.style.SUCCESS(f"{verb}: {email} ({entry['role']})"))


def _demo_password() -> str:
    """The well-known demo password is only for a local SQLite database.

    A hosted database (e.g. Neon behind a Vercel deployment) is reachable by
    anyone, and the seed creates a superuser, so it needs a password of the
    operator's choosing.
    """
    chosen = os.environ.get("DEMO_SEED_PASSWORD", "").strip()
    if chosen:
        if len(chosen) < 12:
            raise CommandError("DEMO_SEED_PASSWORD must be at least 12 characters.")
        return chosen
    if connection.vendor != "sqlite":
        raise CommandError(
            "Refusing to create demo accounts (including an admin) with the public "
            "password 'password123' on a hosted database. Set DEMO_SEED_PASSWORD."
        )
    return DEMO_PASSWORD
