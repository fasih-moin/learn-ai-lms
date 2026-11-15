from django.db import transaction
from rest_framework import serializers

from .models import Course, Lesson, Question, Quiz
from .serializers import CourseSerializer, QuestionFullSerializer, QuizSummarySerializer


class InstructorCourseWriteSerializer(serializers.ModelSerializer):
    isFree = serializers.BooleanField(source="is_free", required=False)
    thumbnailUrl = serializers.URLField(
        source="thumbnail_url",
        required=False,
        allow_blank=True,
    )
    learningOutcomes = serializers.ListField(
        source="learning_outcomes",
        child=serializers.CharField(max_length=200),
        required=False,
        max_length=12,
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
            "learningOutcomes",
        ]

    def validate_slug(self, value: str) -> str:
        qs = Course.objects.filter(slug=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This slug is already in use.")
        return value

    def validate(self, attrs):
        becoming_published = attrs.get("status") == Course.Status.PUBLISHED and (
            self.instance is None or self.instance.status != Course.Status.PUBLISHED
        )
        if becoming_published:
            has_lessons = self.instance is not None and self.instance.lessons.exists()
            if not has_lessons:
                raise serializers.ValidationError(
                    {"status": "Add at least one lesson before publishing."}
                )
        is_free = attrs.get("is_free", self.instance.is_free if self.instance else False)
        if is_free:
            attrs["price"] = 0
        return attrs

    def create(self, validated_data):
        instructor = self.context["request"].user
        return Course.objects.create(instructor=instructor, **validated_data)


class InstructorCourseDetailSerializer(CourseSerializer):
    """Full course payload for instructor screens (all lesson content, no locks)."""

    def to_representation(self, instance):
        self.context["full_access"] = True
        self.context["manages_course"] = True
        self.context.pop("strip_content", None)
        return super().to_representation(instance)


class InstructorLessonSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    duration = serializers.IntegerField(
        source="duration_minutes",
        min_value=0,
        max_value=600,
        required=False,
    )
    videoUrl = serializers.URLField(
        source="video_url",
        required=False,
        allow_null=True,
        allow_blank=True,
    )
    content = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    transcript = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = Lesson
        fields = ["id", "title", "type", "duration", "videoUrl", "content", "transcript", "order"]
        read_only_fields = ["order"]

    def get_id(self, obj: Lesson) -> str:
        return str(obj.pk)

    def validate_videoUrl(self, value):
        return value or None


class InstructorQuestionSerializer(serializers.Serializer):
    question = serializers.CharField(max_length=1000)
    options = serializers.ListField(
        child=serializers.CharField(max_length=300),
        min_length=2,
        max_length=6,
    )
    correctIndex = serializers.IntegerField(min_value=0)
    explanation = serializers.CharField(required=False, allow_blank=True, max_length=2000)

    def validate(self, attrs):
        if attrs["correctIndex"] >= len(attrs["options"]):
            raise serializers.ValidationError(
                {"correctIndex": "Must point at one of the options."}
            )
        return attrs


class InstructorQuizSerializer(serializers.ModelSerializer):
    """Read/write a quiz together with its full question list (answer key included)."""

    timeLimit = serializers.IntegerField(
        source="time_limit_seconds",
        min_value=30,
        max_value=3 * 60 * 60,
        required=False,
    )
    passPercent = serializers.IntegerField(
        source="pass_percent",
        min_value=0,
        max_value=100,
        required=False,
    )
    isPublished = serializers.BooleanField(source="is_published", required=False)
    questions = InstructorQuestionSerializer(many=True, required=False)

    class Meta:
        model = Quiz
        fields = ["title", "timeLimit", "passPercent", "isPublished", "questions"]

    def _replace_questions(self, quiz: Quiz, questions: list[dict]) -> None:
        quiz.questions.all().delete()
        Question.objects.bulk_create(
            [
                Question(
                    quiz=quiz,
                    order=index,
                    text=item["question"],
                    options=item["options"],
                    correct_index=item["correctIndex"],
                    explanation=item.get("explanation", ""),
                )
                for index, item in enumerate(questions)
            ]
        )

    @transaction.atomic
    def create(self, validated_data):
        questions = validated_data.pop("questions", [])
        quiz = Quiz.objects.create(**validated_data)
        self._replace_questions(quiz, questions)
        return quiz

    @transaction.atomic
    def update(self, instance, validated_data):
        questions = validated_data.pop("questions", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save()
        if questions is not None:
            self._replace_questions(instance, questions)
        return instance

    def to_representation(self, instance):
        data = QuizSummarySerializer(instance).data
        data["questions"] = QuestionFullSerializer(instance.questions.all(), many=True).data
        return data
