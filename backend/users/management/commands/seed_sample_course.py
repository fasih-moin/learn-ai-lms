from django.core.management.base import BaseCommand
from django.db import transaction

from courses.demo_data import COURSES, SAMPLE_VIDEO, lesson_content, lesson_transcript
from courses.models import Course, Lesson, Question, Quiz
from courses.progress import recompute_course_duration
from users.models import User


class Command(BaseCommand):
    help = "Create or refresh the published demo catalog (courses, lessons, quizzes)."

    @transaction.atomic
    def handle(self, *args, **options):
        for spec in COURSES:
            instructor = User.objects.filter(email=spec["instructor"]).first()
            if not instructor:
                self.stdout.write(self.style.WARNING("Run seed_demo_users first."))
                return

            course, created = Course.objects.update_or_create(
                slug=spec["slug"],
                defaults={
                    "instructor": instructor,
                    "title": spec["title"],
                    "description": spec["description"],
                    "category": spec["category"],
                    "level": spec["level"],
                    "thumbnail_url": spec["thumbnail"],
                    "price": spec["price"],
                    "is_free": spec["price"] == 0,
                    "learning_outcomes": spec["outcomes"],
                    "status": Course.Status.PUBLISHED,
                },
            )

            # Update lessons in place (by position) so learner progress survives re-seeding.
            existing = list(course.lessons.all())
            for index, (title, minutes, points) in enumerate(spec["lessons"]):
                fields = {
                    "order": index,
                    "title": title,
                    "type": Lesson.LessonType.VIDEO,
                    "duration_minutes": minutes,
                    "video_url": SAMPLE_VIDEO,
                    "content": lesson_content(title, points),
                    "transcript": lesson_transcript(title, points),
                }
                if index < len(existing):
                    Lesson.objects.filter(pk=existing[index].pk).update(**fields)
                else:
                    Lesson.objects.create(course=course, **fields)
            for extra in existing[len(spec["lessons"]):]:
                extra.delete()
            recompute_course_duration(course)

            quiz_spec = spec.get("quiz")
            if quiz_spec:
                quiz, _ = Quiz.objects.update_or_create(
                    course=course,
                    title=quiz_spec["title"],
                    defaults={
                        "time_limit_seconds": quiz_spec["time_limit"],
                        "is_published": True,
                    },
                )
                if quiz.questions.count() != len(quiz_spec["questions"]):
                    quiz.questions.all().delete()
                    Question.objects.bulk_create(
                        [
                            Question(
                                quiz=quiz,
                                order=index,
                                text=text,
                                options=options,
                                correct_index=correct,
                                explanation=explanation,
                            )
                            for index, (text, options, correct, explanation) in enumerate(
                                quiz_spec["questions"]
                            )
                        ]
                    )

            verb = "Created" if created else "Updated"
            self.stdout.write(
                self.style.SUCCESS(
                    f"{verb} course: {course.slug} ({course.lessons.count()} lessons)"
                ),
            )
