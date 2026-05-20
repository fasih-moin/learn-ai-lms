from rest_framework import serializers

from .models import Course
from .serializers import CourseSerializer


class InstructorCourseWriteSerializer(serializers.ModelSerializer):
    isFree = serializers.BooleanField(source="is_free", required=False)
    thumbnailUrl = serializers.CharField(
        source="thumbnail_url",
        required=False,
        allow_blank=True,
    )

    class Meta:
        model = Course
        fields = [
            "title",
            "slug",
            "description",
            "category",
            "level",
            "price",
            "isFree",
            "status",
            "thumbnailUrl",
        ]

    def validate_slug(self, value: str) -> str:
        qs = Course.objects.filter(slug=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This slug is already in use.")
        return value

    def create(self, validated_data):
        instructor = self.context["request"].user
        return Course.objects.create(instructor=instructor, **validated_data)


class InstructorCourseDetailSerializer(CourseSerializer):
    """Full course payload for instructor edit screens."""
