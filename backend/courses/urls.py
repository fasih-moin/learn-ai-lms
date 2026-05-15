from django.urls import path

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
]
