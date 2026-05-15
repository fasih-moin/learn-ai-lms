from __future__ import annotations

from django.db.models import QuerySet
from django.utils import timezone

from .models import Course, Enrollment, Lesson, LessonProgress


def completed_lesson_ids(enrollment: Enrollment) -> set[int]:
    return set(
        LessonProgress.objects.filter(enrollment=enrollment).values_list(
            "lesson_id",
            flat=True,
        ),
    )


def completed_lesson_ids_str(enrollment: Enrollment) -> set[str]:
    return {str(pk) for pk in completed_lesson_ids(enrollment)}


def recompute_enrollment_progress(enrollment: Enrollment) -> None:
    total = enrollment.course.lessons.count()
    if total == 0:
        enrollment.progress = 0
        enrollment.completed_at = None
        enrollment.save(update_fields=["progress", "completed_at"])
        return

    done = LessonProgress.objects.filter(enrollment=enrollment).count()
    enrollment.progress = min(100, round((done / total) * 100))
    if enrollment.progress >= 100:
        enrollment.completed_at = enrollment.completed_at or timezone.now()
    else:
        enrollment.completed_at = None
    enrollment.save(update_fields=["progress", "completed_at"])


def is_lesson_locked(
    lesson: Lesson,
    ordered_lessons: QuerySet[Lesson] | list[Lesson],
    completed: set[int],
) -> bool:
    lessons = list(ordered_lessons)
    index = next((i for i, l in enumerate(lessons) if l.pk == lesson.pk), -1)
    if index <= 0:
        return False
    previous = lessons[index - 1]
    return previous.pk not in completed


def mark_lesson_complete(enrollment: Enrollment, lesson: Lesson) -> LessonProgress:
    progress, _ = LessonProgress.objects.get_or_create(
        enrollment=enrollment,
        lesson=lesson,
    )
    recompute_enrollment_progress(enrollment)
    return progress
