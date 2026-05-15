from django.db.models import F
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView, RetrieveAPIView

from .models import Course, Enrollment, Lesson
from .progress import (
    completed_lesson_ids_str,
    mark_lesson_complete,
)
from .serializers import (
    CourseSerializer,
    EnrollRequestSerializer,
    EnrollmentSerializer,
)


def _enrollment_context(request, course: Course) -> dict:
    context = {"course": course, "completed_lesson_ids": set()}
    if request.user.is_authenticated:
        enrollment = Enrollment.objects.filter(
            student=request.user,
            course=course,
        ).first()
        if enrollment:
            context["completed_lesson_ids"] = completed_lesson_ids_str(enrollment)
    return context


class CourseListView(ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CourseSerializer

    def get_queryset(self):
        return (
            Course.objects.filter(status=Course.Status.PUBLISHED)
            .select_related("instructor")
            .prefetch_related("lessons")
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context.setdefault("completed_lesson_ids", set())
        return context


class CourseDetailView(RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = CourseSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return (
            Course.objects.filter(status=Course.Status.PUBLISHED)
            .select_related("instructor")
            .prefetch_related("lessons")
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        course = self.get_object()
        context.update(_enrollment_context(self.request, course))
        return context


class MyEnrollmentsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        enrollments = (
            Enrollment.objects.filter(student=request.user)
            .select_related("student", "course", "course__instructor")
            .prefetch_related("course__lessons")
        )
        data = EnrollmentSerializer(
            enrollments,
            many=True,
            context={"request": request},
        ).data
        return Response(data)


class EnrollView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = EnrollRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        slug = serializer.validated_data["courseSlug"]
        try:
            course = Course.objects.get(
                slug=slug,
                status=Course.Status.PUBLISHED,
            )
        except Course.DoesNotExist:
            return Response(
                {"error": "Course not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        enrollment, created = Enrollment.objects.get_or_create(
            student=request.user,
            course=course,
        )
        if created:
            Course.objects.filter(pk=course.pk).update(
                enrollment_count=F("enrollment_count") + 1,
            )
            course.refresh_from_db(fields=["enrollment_count"])

        payload = EnrollmentSerializer(
            enrollment,
            context={"request": request},
        ).data
        return Response(
            payload,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class LessonCompleteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, slug: str, lesson_id: str):
        try:
            course = Course.objects.prefetch_related("lessons").get(
                slug=slug,
                status=Course.Status.PUBLISHED,
            )
        except Course.DoesNotExist:
            return Response(
                {"error": "Course not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            lesson = course.lessons.get(pk=int(lesson_id))
        except (Lesson.DoesNotExist, ValueError):
            return Response(
                {"error": "Lesson not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            enrollment = Enrollment.objects.get(student=request.user, course=course)
        except Enrollment.DoesNotExist:
            return Response(
                {"error": "Enroll in this course first."},
                status=status.HTTP_403_FORBIDDEN,
            )

        from .progress import completed_lesson_ids, is_lesson_locked

        completed = completed_lesson_ids(enrollment)
        lessons = list(course.lessons.all())
        if is_lesson_locked(lesson, lessons, completed):
            return Response(
                {"error": "Complete the previous lesson first."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        mark_lesson_complete(enrollment, lesson)
        enrollment.refresh_from_db()

        course_data = CourseSerializer(
            course,
            context=_enrollment_context(request, course),
        ).data
        return Response(
            {
                "enrollment": EnrollmentSerializer(enrollment).data,
                "course": course_data,
            },
        )
