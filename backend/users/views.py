from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import update_last_login
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.db.models import Count, Q
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import InstructorApplication, Notification, User, notify
from .permissions import IsAdmin
from .serializers import (
    AdminUserSerializer,
    InstructorApplicationSerializer,
    LoginSerializer,
    MeSerializer,
    NotificationSerializer,
    PasswordChangeSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    tokens_for_user,
)


class RegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        notify(
            user,
            "Welcome to LearnAI! Browse the catalog to start your first course.",
            Notification.Types.SUCCESS,
            "/courses",
        )
        return Response(
            {"user": MeSerializer(user).data, **tokens_for_user(user)},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        # JWT login bypasses django.contrib.auth.login(), which normally sets this.
        update_last_login(None, user)
        return Response({"user": MeSerializer(user).data, **tokens_for_user(user)})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"user": MeSerializer(request.user).data})

    def patch(self, request):
        serializer = MeSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"user": serializer.data})


class LogoutView(APIView):
    """Client clears cookies; optional server hook for a future token blacklist."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        return Response({"ok": True})


class PasswordChangeView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "auth"

    def post(self, request):
        serializer = PasswordChangeSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["newPassword"])
        request.user.save(update_fields=["password"])
        return Response({"ok": True})


class PasswordResetRequestView(APIView):
    """Always answers 200 so the endpoint cannot be used to probe for accounts."""

    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].lower().strip()
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user and user.has_usable_password():
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            link = f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}"
            send_mail(
                subject="Reset your LearnAI password",
                message=(
                    f"Hi {user.display_name},\n\n"
                    "Use the link below to choose a new password. "
                    "It expires in one hour.\n\n"
                    f"{link}\n\n"
                    "If you did not request this, you can ignore this email."
                ),
                from_email=None,
                recipient_list=[user.email],
                fail_silently=True,
            )
        return Response({"ok": True})


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        invalid = Response(
            {"error": "This reset link is invalid or has expired."},
            status=status.HTTP_400_BAD_REQUEST,
        )
        try:
            pk = int(force_str(urlsafe_base64_decode(data["uid"])))
            user = User.objects.get(pk=pk, is_active=True)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            return invalid
        if not default_token_generator.check_token(user, data["token"]):
            return invalid

        try:
            validate_password(data["password"], user=user)
        except ValidationError as exc:
            return Response(
                {"password": list(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(data["password"])
        user.save(update_fields=["password"])
        return Response({"ok": True})


class NotificationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Notification.objects.filter(user=request.user)
        return Response(
            {
                "notifications": NotificationSerializer(qs[:30], many=True).data,
                "unreadCount": qs.filter(is_read=False).count(),
            }
        )


class NotificationReadView(APIView):
    """Mark notifications read: `{"ids": ["1", "2"]}`, or all of them when omitted."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        qs = Notification.objects.filter(user=request.user, is_read=False)
        ids = request.data.get("ids")
        if isinstance(ids, list) and ids:
            qs = qs.filter(pk__in=[int(i) for i in ids if str(i).isdigit()])
        qs.update(is_read=True)
        return Response({"ok": True})


class MyInstructorApplicationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        application = InstructorApplication.objects.filter(user=request.user).first()
        return Response(
            {
                "application": InstructorApplicationSerializer(application).data
                if application
                else None
            }
        )

    def post(self, request):
        if request.user.role != User.Roles.STUDENT:
            return Response(
                {"error": "Only student accounts can apply to become an instructor."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if InstructorApplication.objects.filter(
            user=request.user,
            status=InstructorApplication.Status.PENDING,
        ).exists():
            return Response(
                {"error": "You already have a pending application."},
                status=status.HTTP_409_CONFLICT,
            )
        serializer = InstructorApplicationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        application = serializer.save(user=request.user)
        for admin in User.objects.filter(role=User.Roles.ADMIN, is_active=True):
            notify(
                admin,
                f"{request.user.display_name} applied to become an instructor.",
                Notification.Types.INFO,
                "/admin/approvals",
            )
        return Response(
            {"application": InstructorApplicationSerializer(application).data},
            status=status.HTTP_201_CREATED,
        )


# ------------------------------------------------------------------ admin


class AdminUserListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = User.objects.order_by("-date_joined")
        q = request.query_params.get("q", "").strip()
        role = request.query_params.get("role", "").strip()
        if q:
            qs = qs.filter(Q(email__icontains=q) | Q(display_name__icontains=q))
        if role in User.Roles.values:
            qs = qs.filter(role=role)
        return Response(
            {
                "users": AdminUserSerializer(qs[:200], many=True).data,
                "total": qs.count(),
            }
        )


class AdminUserDetailView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, pk: int):
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({"error": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        if user.pk == request.user.pk:
            return Response(
                {"error": "You cannot change your own role or status."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        allowed = {k: v for k, v in request.data.items() if k in ("role", "isActive")}
        serializer = AdminUserSerializer(user, data=allowed, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        # Keep Django-admin access in sync with the app role.
        is_admin = user.role == User.Roles.ADMIN
        if user.is_staff != is_admin:
            user.is_staff = is_admin
            user.is_superuser = is_admin
            user.save(update_fields=["is_staff", "is_superuser"])
        return Response({"user": serializer.data})


class AdminApplicationListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = InstructorApplication.objects.select_related("user")
        wanted = request.query_params.get("status", "pending")
        if wanted in InstructorApplication.Status.values:
            qs = qs.filter(status=wanted)
        return Response(
            {"applications": InstructorApplicationSerializer(qs, many=True).data}
        )


class AdminApplicationDetailView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, pk: int):
        try:
            application = InstructorApplication.objects.select_related("user").get(pk=pk)
        except InstructorApplication.DoesNotExist:
            return Response(
                {"error": "Application not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        decision = request.data.get("status")
        if decision not in ("approved", "rejected"):
            return Response(
                {"error": "status must be 'approved' or 'rejected'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if application.status != InstructorApplication.Status.PENDING:
            return Response(
                {"error": "This application was already reviewed."},
                status=status.HTTP_409_CONFLICT,
            )
        application.status = decision
        application.reviewed_at = timezone.now()
        application.reviewed_by = request.user
        application.save(update_fields=["status", "reviewed_at", "reviewed_by"])

        applicant = application.user
        if decision == "approved":
            if applicant.role == User.Roles.STUDENT:
                applicant.role = User.Roles.INSTRUCTOR
                applicant.save(update_fields=["role"])
            notify(
                applicant,
                "Your instructor application was approved. Welcome aboard!",
                Notification.Types.SUCCESS,
                "/instructor/dashboard",
            )
        else:
            notify(
                applicant,
                "Your instructor application was not approved this time.",
                Notification.Types.WARNING,
                "/profile",
            )
        return Response(
            {"application": InstructorApplicationSerializer(application).data}
        )


class AdminStatsView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        from courses.models import Course, Enrollment, PostFlag

        # Cumulative user count at the end of each of the last 8 weeks.
        now = timezone.now()
        growth = []
        for weeks_ago in range(7, -1, -1):
            cutoff = now - timedelta(weeks=weeks_ago)
            growth.append(
                {
                    "week": cutoff.strftime("%b %d"),
                    "users": User.objects.filter(date_joined__lte=cutoff).count(),
                }
            )

        top = (
            Course.objects.annotate(n=Count("enrollments"))
            .order_by("-n", "title")
            .values("title", "n")[:5]
        )
        return Response(
            {
                "totalUsers": User.objects.count(),
                "students": User.objects.filter(role=User.Roles.STUDENT).count(),
                "instructors": User.objects.filter(role=User.Roles.INSTRUCTOR).count(),
                "publishedCourses": Course.objects.filter(
                    status=Course.Status.PUBLISHED
                ).count(),
                "draftCourses": Course.objects.filter(status=Course.Status.DRAFT).count(),
                "enrollments": Enrollment.objects.count(),
                "pendingApplications": InstructorApplication.objects.filter(
                    status=InstructorApplication.Status.PENDING
                ).count(),
                "openFlags": PostFlag.objects.filter(status=PostFlag.Status.OPEN).count(),
                "userGrowth": growth,
                "topCourses": [
                    {"title": t["title"], "enrollments": t["n"]} for t in top
                ],
            }
        )
