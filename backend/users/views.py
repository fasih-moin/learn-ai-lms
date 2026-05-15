from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .serializers import (
    LoginSerializer,
    RegisterSerializer,
    UserPublicSerializer,
    tokens_for_user,
)


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token_pair = tokens_for_user(user)
        return Response(
            {
                "user": UserPublicSerializer(user).data,
                **token_pair,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        token_pair = tokens_for_user(user)
        return Response(
            {
                "user": UserPublicSerializer(user).data,
                **token_pair,
            },
        )


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"user": UserPublicSerializer(request.user).data})


class LogoutView(APIView):
    """Client clears cookies; optional server hook for future token blacklist."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        return Response({"ok": True})
