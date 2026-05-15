from rest_framework import serializers

from users.models import User
from users.serializers import UserPublicSerializer

from .models import Course, Enrollment, Lesson


class UserSummarySerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    name = serializers.CharField(source="display_name")
    avatar = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="date_joined")

    class Meta:
        model = User
        fields = ["id", "name", "email", "role", "avatar", "createdAt"]

    def get_id(self, obj: User) -> str:
        return str(obj.pk)

    def get_avatar(self, obj: User) -> str | None:
        return obj.avatar_url or None


class LessonSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    duration = serializers.IntegerField(source="duration_minutes")
    videoUrl = serializers.CharField(
        source="video_url",
        allow_null=True,
        allow_blank=True,
        required=False,
    )
    content = serializers.CharField(allow_null=True, allow_blank=True, required=False)
    isCompleted = serializers.SerializerMethodField()
    isLocked = serializers.SerializerMethodField()

    class Meta:
        model = Lesson
        fields = [
            "id",
            "title",
            "type",
            "duration",
            "videoUrl",
            "content",
            "isCompleted",
            "isLocked",
        ]

    def get_id(self, obj: Lesson) -> str:
        return str(obj.pk)

    def _completed_ids(self) -> set[str]:
        return self.context.get("completed_lesson_ids", set())

    def get_isCompleted(self, obj: Lesson) -> bool:
        return str(obj.pk) in self._completed_ids()

    def get_isLocked(self, obj: Lesson) -> bool:
        completed_str = self._completed_ids()
        if str(obj.pk) in completed_str:
            return False
        course = self.context.get("course")
        if course is None:
            return False
        lessons = list(course.lessons.all())
        index = next((i for i, l in enumerate(lessons) if l.pk == obj.pk), -1)
        if index <= 0:
            return False
        previous = lessons[index - 1]
        return str(previous.pk) not in completed_str


class CourseSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    instructor = UserSummarySerializer(read_only=True)
    lessons = LessonSerializer(many=True, read_only=True)
    enrollmentCount = serializers.IntegerField(source="enrollment_count")
    isFree = serializers.BooleanField(source="is_free")
    thumbnail = serializers.CharField(source="thumbnail_url", allow_blank=True)
    duration = serializers.IntegerField(source="duration_minutes")
    rating = serializers.FloatField()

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
            "lessons",
        ]

    def get_id(self, obj: Course) -> str:
        return str(obj.pk)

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
        return super().to_representation(instance)


class EnrollRequestSerializer(serializers.Serializer):
    courseSlug = serializers.SlugField()
