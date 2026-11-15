from rest_framework import serializers

from users.models import User
from users.serializers import AuthorSerializer, UserPublicSerializer

from .models import (
    Certificate,
    Course,
    DiscussionPost,
    Enrollment,
    Lesson,
    Question,
    Quiz,
    Review,
)


class UserSummarySerializer(UserPublicSerializer):
    """Instructor card on a course. Email is left out of public payloads."""

    email = serializers.SerializerMethodField()
    headline = serializers.CharField(read_only=True)
    bio = serializers.CharField(read_only=True)

    class Meta(UserPublicSerializer.Meta):
        model = User
        fields = UserPublicSerializer.Meta.fields + ["headline", "bio"]

    def get_email(self, obj: User) -> str:
        return ""


class LessonSerializer(serializers.ModelSerializer):
    """Learner-facing lesson.

    Context keys (all optional):
      course                – the parent Course (needed for lock/preview logic)
      completed_lesson_ids  – set[str] of lessons the viewer finished
      full_access           – viewer is enrolled / owns the course / is admin
      manages_course        – viewer owns the course or is admin (never locked)
      strip_content         – list views: omit heavy fields entirely
    """

    id = serializers.SerializerMethodField()
    duration = serializers.IntegerField(source="duration_minutes")
    videoUrl = serializers.SerializerMethodField()
    content = serializers.SerializerMethodField()
    transcript = serializers.SerializerMethodField()
    isCompleted = serializers.SerializerMethodField()
    isLocked = serializers.SerializerMethodField()
    isPreview = serializers.SerializerMethodField()

    class Meta:
        model = Lesson
        fields = [
            "id",
            "title",
            "type",
            "duration",
            "videoUrl",
            "content",
            "transcript",
            "isCompleted",
            "isLocked",
            "isPreview",
        ]

    def get_id(self, obj: Lesson) -> str:
        return str(obj.pk)

    def _completed_ids(self) -> set[str]:
        return self.context.get("completed_lesson_ids", set())

    def _ordered_lessons(self) -> list[Lesson]:
        course = self.context.get("course")
        return list(course.lessons.all()) if course is not None else []

    def _index(self, obj: Lesson) -> int:
        lessons = self._ordered_lessons()
        return next((i for i, item in enumerate(lessons) if item.pk == obj.pk), -1)

    def get_isPreview(self, obj: Lesson) -> bool:
        return self._index(obj) == 0

    def _can_read(self, obj: Lesson) -> bool:
        if self.context.get("strip_content"):
            return False
        return bool(self.context.get("full_access")) or self.get_isPreview(obj)

    def get_videoUrl(self, obj: Lesson) -> str | None:
        return (obj.video_url or None) if self._can_read(obj) else None

    def get_content(self, obj: Lesson) -> str | None:
        return (obj.content or None) if self._can_read(obj) else None

    def get_transcript(self, obj: Lesson) -> str | None:
        return (obj.transcript or None) if self._can_read(obj) else None

    def get_isCompleted(self, obj: Lesson) -> bool:
        return str(obj.pk) in self._completed_ids()

    def get_isLocked(self, obj: Lesson) -> bool:
        if self.context.get("manages_course"):
            return False
        completed = self._completed_ids()
        if str(obj.pk) in completed:
            return False
        index = self._index(obj)
        if index <= 0:
            return False
        if not self.context.get("full_access"):
            return True  # must enroll to go past the preview lesson
        previous = self._ordered_lessons()[index - 1]
        return str(previous.pk) not in completed


class QuizSummarySerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    timeLimit = serializers.IntegerField(source="time_limit_seconds")
    passPercent = serializers.IntegerField(source="pass_percent")
    isPublished = serializers.BooleanField(source="is_published")
    questionCount = serializers.SerializerMethodField()
    courseId = serializers.SerializerMethodField()
    courseSlug = serializers.CharField(source="course.slug", read_only=True)
    courseTitle = serializers.CharField(source="course.title", read_only=True)
    bestScore = serializers.SerializerMethodField()

    class Meta:
        model = Quiz
        fields = [
            "id",
            "title",
            "timeLimit",
            "passPercent",
            "isPublished",
            "questionCount",
            "courseId",
            "courseSlug",
            "courseTitle",
            "bestScore",
        ]

    def get_id(self, obj: Quiz) -> str:
        return str(obj.pk)

    def get_courseId(self, obj: Quiz) -> str:
        return str(obj.course_id)

    def get_questionCount(self, obj: Quiz) -> int:
        return len(obj.questions.all())

    def get_bestScore(self, obj: Quiz) -> int | None:
        return self.context.get("best_scores", {}).get(obj.pk)


class QuestionTakeSerializer(serializers.ModelSerializer):
    """Question as shown while taking a quiz — no answer key."""

    id = serializers.SerializerMethodField()
    question = serializers.CharField(source="text")

    class Meta:
        model = Question
        fields = ["id", "question", "options"]

    def get_id(self, obj: Question) -> str:
        return str(obj.pk)


class QuestionFullSerializer(QuestionTakeSerializer):
    correctIndex = serializers.IntegerField(source="correct_index")

    class Meta(QuestionTakeSerializer.Meta):
        fields = ["id", "question", "options", "correctIndex", "explanation"]


class QuizTakeSerializer(QuizSummarySerializer):
    questions = QuestionTakeSerializer(many=True, read_only=True)

    class Meta(QuizSummarySerializer.Meta):
        fields = QuizSummarySerializer.Meta.fields + ["questions"]


class CourseSerializer(serializers.ModelSerializer):
    """Course payload matching the frontend `Course` type.

    Extra context keys: `enrollment_progress` – dict[course_id, progress] for
    the viewer, used to fill `isEnrolled` / `progress`.
    """

    id = serializers.SerializerMethodField()
    instructor = UserSummarySerializer(read_only=True)
    lessons = LessonSerializer(many=True, read_only=True)
    enrollmentCount = serializers.IntegerField(source="enrollment_count")
    isFree = serializers.BooleanField(source="is_free")
    thumbnail = serializers.CharField(source="thumbnail_url", allow_blank=True)
    duration = serializers.IntegerField(source="duration_minutes")
    rating = serializers.FloatField()
    learningOutcomes = serializers.JSONField(source="learning_outcomes")
    isEnrolled = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = Course
        fields = [
            "id",
            "slug",
            "title",
            "description",
            "instructor",
            "category",
            "level",
            "duration",
            "thumbnail",
            "rating",
            "enrollmentCount",
            "price",
            "isFree",
            "status",
            "learningOutcomes",
            "isEnrolled",
            "progress",
            "createdAt",
            "lessons",
        ]

    def get_id(self, obj: Course) -> str:
        return str(obj.pk)

    def get_isEnrolled(self, obj: Course) -> bool:
        return obj.pk in self.context.get("enrollment_progress", {})

    def get_progress(self, obj: Course) -> int | None:
        return self.context.get("enrollment_progress", {}).get(obj.pk)

    def to_representation(self, instance):
        self.context["course"] = instance
        return super().to_representation(instance)


class EnrollmentSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    student = UserPublicSerializer(read_only=True)
    course = CourseSerializer(read_only=True)
    enrolledAt = serializers.DateTimeField(source="enrolled_at")
    completedAt = serializers.DateTimeField(source="completed_at", allow_null=True)

    class Meta:
        model = Enrollment
        fields = [
            "id",
            "student",
            "course",
            "progress",
            "enrolledAt",
            "completedAt",
        ]

    def get_id(self, obj: Enrollment) -> str:
        return str(obj.pk)

    def to_representation(self, instance):
        from .progress import completed_lesson_ids_str

        self.context["completed_lesson_ids"] = completed_lesson_ids_str(instance)
        self.context["course"] = instance.course
        self.context["full_access"] = True
        self.context["manages_course"] = False
        self.context["enrollment_progress"] = {instance.course_id: instance.progress}
        return super().to_representation(instance)


class EnrollRequestSerializer(serializers.Serializer):
    courseSlug = serializers.SlugField()


class CertificateSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    issuedAt = serializers.DateTimeField(source="issued_at")
    certificateUrl = serializers.SerializerMethodField()
    studentName = serializers.CharField(source="enrollment.student.display_name")
    courseTitle = serializers.CharField(source="enrollment.course.title")
    courseSlug = serializers.CharField(source="enrollment.course.slug")
    instructorName = serializers.CharField(
        source="enrollment.course.instructor.display_name",
    )
    durationMinutes = serializers.IntegerField(
        source="enrollment.course.duration_minutes",
    )

    class Meta:
        model = Certificate
        fields = [
            "id",
            "code",
            "issuedAt",
            "certificateUrl",
            "studentName",
            "courseTitle",
            "courseSlug",
            "instructorName",
            "durationMinutes",
        ]

    def get_id(self, obj: Certificate) -> str:
        return str(obj.pk)

    def get_certificateUrl(self, obj: Certificate) -> str:
        return f"/certificates/{obj.code}"


class ReviewSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    author = serializers.CharField(source="student.display_name", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    isMine = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ["id", "author", "rating", "title", "body", "createdAt", "isMine"]

    def get_id(self, obj: Review) -> str:
        return str(obj.pk)

    def get_isMine(self, obj: Review) -> bool:
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.student_id == request.user.pk)


class DiscussionPostSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    author = AuthorSerializer(read_only=True)
    parentId = serializers.SerializerMethodField()
    body = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    isRemoved = serializers.BooleanField(source="is_removed", read_only=True)
    isMine = serializers.SerializerMethodField()
    isInstructor = serializers.SerializerMethodField()
    canDelete = serializers.SerializerMethodField()

    class Meta:
        model = DiscussionPost
        fields = [
            "id",
            "author",
            "parentId",
            "body",
            "createdAt",
            "isRemoved",
            "isMine",
            "isInstructor",
            "canDelete",
        ]

    def get_id(self, obj) -> str:
        return str(obj.pk)

    def get_parentId(self, obj) -> str | None:
        return str(obj.parent_id) if obj.parent_id else None

    def get_body(self, obj) -> str:
        return "This post was removed by a moderator." if obj.is_removed else obj.body

    def _user(self):
        request = self.context.get("request")
        return request.user if request else None

    def get_isMine(self, obj) -> bool:
        user = self._user()
        return bool(user and obj.author_id == user.pk)

    def get_isInstructor(self, obj) -> bool:
        return obj.author_id == self.context.get("course_instructor_id")

    def get_canDelete(self, obj) -> bool:
        if obj.is_removed:
            return False
        return self.get_isMine(obj) or bool(self.context.get("manages_course"))
