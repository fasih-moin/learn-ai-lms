from rest_framework.permissions import BasePermission

from .models import Course, Enrollment


class IsInstructorOrAdmin(BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        role = getattr(request.user, "role", None)
        return role in ("instructor", "admin")


class IsCourseOwnerOrAdmin(BasePermission):
    def has_object_permission(self, request, view, obj):
        return manages_course(request.user, obj)


def manages_course(user, course: Course) -> bool:
    """True for the course's instructor and for admins."""
    if not user.is_authenticated:
        return False
    if getattr(user, "role", None) == "admin":
        return True
    return course.instructor_id == user.pk


def get_enrollment(user, course: Course) -> Enrollment | None:
    if not user.is_authenticated:
        return None
    return Enrollment.objects.filter(student=user, course=course).first()


def can_view_course_content(user, course: Course) -> bool:
    """Enrolled learners, the owning instructor, and admins see full lessons."""
    return manages_course(user, course) or get_enrollment(user, course) is not None
