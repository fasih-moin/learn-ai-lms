from django.conf import settings
from django.db import models


class Course(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"

    instructor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="courses_teaching",
    )
    slug = models.SlugField(max_length=200, unique=True)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=120)
    level = models.CharField(max_length=80)
    duration_minutes = models.PositiveIntegerField(default=0)
    thumbnail_url = models.URLField(blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    enrollment_count = models.PositiveIntegerField(default=0)
    price = models.PositiveIntegerField(
        default=0,
        help_text="Whole currency units (matches frontend mock).",
    )
    is_free = models.BooleanField(default=False)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]


class Lesson(models.Model):
    class LessonType(models.TextChoices):
        VIDEO = "video", "Video"
        READING = "reading", "Reading"
        QUIZ = "quiz", "Quiz"

    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="lessons",
    )
    order = models.PositiveSmallIntegerField(default=0)
    title = models.CharField(max_length=255)
    type = models.CharField(
        max_length=20,
        choices=LessonType.choices,
        default=LessonType.VIDEO,
    )
    duration_minutes = models.PositiveSmallIntegerField(default=0)
    video_url = models.URLField(blank=True, null=True)
    content = models.TextField(blank=True, null=True)

    class Meta:
        ordering = ["order", "id"]
