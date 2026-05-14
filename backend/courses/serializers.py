from rest_framework import serializers

from users.models import User

from .models import Course, Lesson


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

    def get_isCompleted(self, obj: Lesson) -> bool:
        return False

    def get_isLocked(self, obj: Lesson) -> bool:
        return False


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
