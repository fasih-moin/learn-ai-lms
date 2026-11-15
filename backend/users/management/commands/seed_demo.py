from django.core.management import call_command
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Run every demo seed in order (users, catalog, enrollments). Safe to re-run."

    def handle(self, *args, **options):
        for name in ("seed_demo_users", "seed_sample_course", "seed_demo_enrollments"):
            call_command(name, stdout=self.stdout)
