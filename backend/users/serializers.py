from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import InstructorApplication, Notification, User


class UserPublicSerializer(serializers.ModelSerializer):
    """Identity payload used by the frontend `User` type."""

    id = serializers.SerializerMethodField()
    name = serializers.CharField(source="display_name")
    avatar = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="date_joined", read_only=True)

    class Meta:
        model = User
        fields = ["id", "name", "email", "role", "avatar", "createdAt"]

    def get_id(self, obj: User) -> str:
        return str(obj.pk)

    def get_avatar(self, obj: User) -> str | None:
        return obj.avatar_url or None


class AuthorSerializer(UserPublicSerializer):
    """Like UserPublicSerializer but without the email address."""

    class Meta(UserPublicSerializer.Meta):
        fields = ["id", "name", "role", "avatar"]


class MeSerializer(serializers.ModelSerializer):
    """The signed-in user's own profile, including private settings."""

    id = serializers.SerializerMethodField()
    name = serializers.CharField(source="display_name", min_length=2, max_length=150)
    avatar = serializers.URLField(
        source="avatar_url",
        required=False,
        allow_null=True,
        allow_blank=True,
        max_length=200,
    )
    createdAt = serializers.DateTimeField(source="date_joined", read_only=True)
    notifyDigest = serializers.BooleanField(source="notify_digest", required=False)
    notifyDeadlines = serializers.BooleanField(source="notify_deadlines", required=False)
    notifyMarketing = serializers.BooleanField(source="notify_marketing", required=False)

    class Meta:
        model = User
        fields = [
            "id",
            "name",
            "email",
            "role",
            "avatar",
            "createdAt",
            "headline",
            "bio",
            "notifyDigest",
            "notifyDeadlines",
            "notifyMarketing",
        ]
        read_only_fields = ["email", "role"]

    def get_id(self, obj: User) -> str:
        return str(obj.pk)

    def validate_avatar(self, value):
        return value or None

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["avatar"] = instance.avatar_url or None
        return data


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)

    def validate_email(self, value: str) -> str:
        email = value.lower().strip()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("Email already registered.")
        return email

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(
            email=validated_data["email"],
            display_name=validated_data["name"].strip(),
            password=validated_data["password"],
            role=User.Roles.STUDENT,
        )


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs["email"].lower().strip()
        user = authenticate(
            request=self.context.get("request"),
            email=email,
            password=attrs["password"],
        )
        # authenticate() also returns None for deactivated accounts.
        if user is None:
            raise serializers.ValidationError("Invalid email or password.")
        attrs["user"] = user
        return attrs


class PasswordChangeSerializer(serializers.Serializer):
    currentPassword = serializers.CharField(write_only=True)
    newPassword = serializers.CharField(write_only=True, min_length=8)

    def validate_currentPassword(self, value: str) -> str:
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate_newPassword(self, value: str) -> str:
        validate_password(value, user=self.context["request"].user)
        return value


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(write_only=True, min_length=8)


class NotificationSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    userId = serializers.SerializerMethodField()
    isRead = serializers.BooleanField(source="is_read")
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = Notification
        fields = ["id", "userId", "message", "type", "link", "isRead", "createdAt"]

    def get_id(self, obj) -> str:
        return str(obj.pk)

    def get_userId(self, obj) -> str:
        return str(obj.user_id)


class InstructorApplicationSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    name = serializers.CharField(source="user.display_name", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    appliedAt = serializers.DateTimeField(source="created_at", read_only=True)
    reviewedAt = serializers.DateTimeField(source="reviewed_at", read_only=True)

    class Meta:
        model = InstructorApplication
        fields = [
            "id",
            "name",
            "email",
            "expertise",
            "motivation",
            "status",
            "appliedAt",
            "reviewedAt",
        ]
        read_only_fields = ["status"]

    def get_id(self, obj) -> str:
        return str(obj.pk)


class AdminUserSerializer(UserPublicSerializer):
    isActive = serializers.BooleanField(source="is_active", required=False)
    lastLogin = serializers.DateTimeField(source="last_login", read_only=True)

    class Meta(UserPublicSerializer.Meta):
        fields = UserPublicSerializer.Meta.fields + ["isActive", "lastLogin"]
        read_only_fields = ["email"]
        extra_kwargs = {"role": {"required": False}}


def tokens_for_user(user: User) -> dict[str, str]:
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }
