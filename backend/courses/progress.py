from __future__ import annotations

from django.db.models import Avg, QuerySet, Sum
from django.utils import timezone

from users.models import Notification, notify

from .models import Certificate, Course, Enrollment, Lesson, LessonProgress, Review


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
    """Refresh `progress`; the first time it reaches 100% issue a certificate.

    `completed_at` is sticky: adding lessons to a course later lowers progress
    but does not un-complete learners who already finished.
    """
    total = enrollment.course.lessons.count()
    done = LessonProgress.objects.filter(enrollment=enrollment).count()
    enrollment.progress = min(100, round((done / total) * 100)) if total else 0

    newly_completed = enrollment.progress >= 100 and enrollment.completed_at is None
    if newly_completed:
        enrollment.completed_at = timezone.now()
    enrollment.save(update_fields=["progress", "completed_at"])

    if newly_completed:
        certificate, created = Certificate.objects.get_or_create(enrollment=enrollment)
        if created:
            notify(
                enrollment.student,
                f"You completed {enrollment.course.title} — your certificate is ready.",
                Notification.Types.SUCCESS,
                f"/certificates/{certificate.code}",
            )


def recompute_course_enrollments(course: Course) -> None:
    """Call after lessons are added or removed so progress stays accurate."""
    for enrollment in course.enrollments.select_related("course", "student"):
        recompute_enrollment_progress(enrollment)


def recompute_course_duration(course: Course) -> None:
    total = course.lessons.aggregate(total=Sum("duration_minutes"))["total"] or 0
    Course.objects.filter(pk=course.pk).update(duration_minutes=total)
    course.duration_minutes = total


def recompute_course_rating(course: Course) -> None:
    average = Review.objects.filter(course=course).aggregate(avg=Avg("rating"))["avg"]
    rating = round(average, 2) if average else 0
    Course.objects.filter(pk=course.pk).update(rating=rating)
    course.rating = rating


def is_lesson_locked(
    lesson: Lesson,
    ordered_lessons: QuerySet[Lesson] | list[Lesson],
    completed: set[int],
) -> bool:
    if lesson.pk in completed:
        return False
    lessons = list(ordered_lessons)
    index = next((i for i, item in enumerate(lessons) if item.pk == lesson.pk), -1)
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
