from django.urls import path

from .instructor_views import (
    InstructorCourseDetailView,
    InstructorCourseListCreateView,
)
from .views import (
    CourseDetailView,
    CourseListView,
    EnrollView,
    LessonCompleteView,
    MyEnrollmentsView,
)

urlpatterns = [
    path("courses/", CourseListView.as_view(), name="course-list"),
    path("courses/<slug:slug>/", CourseDetailView.as_view(), name="course-detail"),
    path(
        "courses/<slug:slug>/lessons/<int:lesson_id>/complete/",
        LessonCompleteView.as_view(),
        name="lesson-complete",
    ),
    path("enrollments/me/", MyEnrollmentsView.as_view(), name="enrollments-me"),
    path("enrollments/", EnrollView.as_view(), name="enrollments-create"),
    path(
        "instructor/courses/",
        InstructorCourseListCreateView.as_view(),
        name="instructor-course-list",
    ),
    path(
        "instructor/courses/<slug:slug>/",
        InstructorCourseDetailView.as_view(),
        name="instructor-course-detail",
    ),
]
