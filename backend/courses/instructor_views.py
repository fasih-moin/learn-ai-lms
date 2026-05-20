from rest_framework import status
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.response import Response

from users.models import User

from .instructor_serializers import (
    InstructorCourseDetailSerializer,
    InstructorCourseWriteSerializer,
)
from .models import Course
from .permissions import IsCourseOwnerOrAdmin, IsInstructorOrAdmin


class InstructorCourseQuerysetMixin:
    def get_queryset(self):
        user = self.request.user
        qs = Course.objects.select_related("instructor").prefetch_related("lessons")
        if getattr(user, "role", None) == User.Roles.ADMIN:
            return qs
        return qs.filter(instructor=user)


class InstructorCourseListCreateView(InstructorCourseQuerysetMixin, ListCreateAPIView):
    permission_classes = [IsInstructorOrAdmin]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return InstructorCourseWriteSerializer
        return InstructorCourseDetailSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        course = serializer.save()
        output = InstructorCourseDetailSerializer(course, context={"request": request})
        return Response(output.data, status=status.HTTP_201_CREATED)


class InstructorCourseDetailView(
    InstructorCourseQuerysetMixin,
    RetrieveUpdateDestroyAPIView,
):
    permission_classes = [IsInstructorOrAdmin, IsCourseOwnerOrAdmin]
    lookup_field = "slug"

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return InstructorCourseWriteSerializer
        return InstructorCourseDetailSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        course = serializer.save()
        output = InstructorCourseDetailSerializer(course, context={"request": request})
        return Response(output.data)
