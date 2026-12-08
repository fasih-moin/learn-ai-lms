from django.contrib import admin

from .models import (
    Certificate,
    Course,
    DiscussionPost,
    Enrollment,
    Lesson,
    LessonNote,
    LessonProgress,
    PostFlag,
    Question,
    Quiz,
    QuizAttempt,
    Review,
)


class LessonInline(admin.TabularInline):
    model = Lesson
    extra = 0
    ordering = ("order",)
    fields = ("order", "title", "type", "duration_minutes", "video_url")


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "instructor", "status", "created_at")
    list_filter = ("status", "category")
    search_fields = ("title", "slug", "description")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [LessonInline]


@admin.register(Lesson)
class LessonAdmin(admin.ModelAdmin):
    list_display = ("title", "course", "order", "type")
    list_filter = ("type",)


@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ("student", "course", "progress", "enrolled_at")
    list_filter = ("course",)
    search_fields = ("student__email", "course__title")


@admin.register(LessonProgress)
class LessonProgressAdmin(admin.ModelAdmin):
    list_display = ("enrollment", "lesson", "completed_at")


class QuestionInline(admin.StackedInline):
    model = Question
    extra = 0


@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = ("title", "course", "is_published", "pass_percent")
    list_filter = ("is_published",)
    inlines = [QuestionInline]


@admin.register(QuizAttempt)
class QuizAttemptAdmin(admin.ModelAdmin):
    list_display = ("quiz", "student", "score", "passed", "completed_at")


@admin.register(Certificate)
class CertificateAdmin(admin.ModelAdmin):
    list_display = ("code", "enrollment", "issued_at")
    search_fields = ("code", "enrollment__student__email")


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("course", "student", "rating", "created_at")
    list_filter = ("rating",)


@admin.register(DiscussionPost)
class DiscussionPostAdmin(admin.ModelAdmin):
    list_display = ("lesson", "author", "is_removed", "created_at")
    list_filter = ("is_removed",)


@admin.register(PostFlag)
class PostFlagAdmin(admin.ModelAdmin):
    list_display = ("post", "reporter", "status", "created_at")
    list_filter = ("status",)


admin.site.register(LessonNote)
