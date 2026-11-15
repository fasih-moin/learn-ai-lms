from django.urls import path

from . import instructor_views as iv
from . import views

urlpatterns = [
    # Catalog & learning
    path("courses/", views.CourseListView.as_view(), name="course-list"),
    path("courses/<slug:slug>/", views.CourseDetailView.as_view(), name="course-detail"),
    path(
        "courses/<slug:slug>/lessons/<int:lesson_id>/complete/",
        views.LessonCompleteView.as_view(),
        name="lesson-complete",
    ),
    path(
        "courses/<slug:slug>/reviews/",
        views.CourseReviewsView.as_view(),
        name="course-reviews",
    ),
    path("enrollments/me/", views.MyEnrollmentsView.as_view(), name="enrollments-me"),
    path("enrollments/", views.EnrollView.as_view(), name="enrollments-create"),
    path("lessons/<int:lesson_id>/note/", views.LessonNoteView.as_view(), name="lesson-note"),
    path(
        "lessons/<int:lesson_id>/discussion/",
        views.LessonDiscussionView.as_view(),
        name="lesson-discussion",
    ),
    path(
        "discussion/<int:post_id>/",
        views.DiscussionPostDetailView.as_view(),
        name="discussion-post",
    ),
    path(
        "discussion/<int:post_id>/flag/",
        views.DiscussionPostFlagView.as_view(),
        name="discussion-post-flag",
    ),
    path("quizzes/", views.MyQuizzesView.as_view(), name="quiz-list"),
    path("quizzes/<int:quiz_id>/", views.QuizDetailView.as_view(), name="quiz-detail"),
    path(
        "quizzes/<int:quiz_id>/submit/",
        views.QuizSubmitView.as_view(),
        name="quiz-submit",
    ),
    path("certificates/me/", views.MyCertificatesView.as_view(), name="certificates-me"),
    path(
        "certificates/<str:code>/",
        views.CertificateVerifyView.as_view(),
        name="certificate-verify",
    ),
    path("student/dashboard/", views.StudentDashboardView.as_view(), name="student-dashboard"),
    # Instructor
    path("instructor/stats/", iv.InstructorStatsView.as_view(), name="instructor-stats"),
    path(
        "instructor/courses/",
        iv.InstructorCourseListCreateView.as_view(),
        name="instructor-course-list",
    ),
    path(
        "instructor/courses/<slug:slug>/",
        iv.InstructorCourseDetailView.as_view(),
        name="instructor-course-detail",
    ),
    path(
        "instructor/courses/<slug:slug>/lessons/",
        iv.InstructorLessonListCreateView.as_view(),
        name="instructor-lesson-list",
    ),
    path(
        "instructor/courses/<slug:slug>/lessons/reorder/",
        iv.InstructorLessonReorderView.as_view(),
        name="instructor-lesson-reorder",
    ),
    path(
        "instructor/lessons/<int:pk>/",
        iv.InstructorLessonDetailView.as_view(),
        name="instructor-lesson-detail",
    ),
    path(
        "instructor/courses/<slug:slug>/quizzes/",
        iv.InstructorQuizListCreateView.as_view(),
        name="instructor-quiz-list",
    ),
    path(
        "instructor/quizzes/<int:pk>/",
        iv.InstructorQuizDetailView.as_view(),
        name="instructor-quiz-detail",
    ),
    # Admin moderation
    path("admin/flags/", views.AdminFlagListView.as_view(), name="admin-flags"),
    path("admin/flags/<int:pk>/", views.AdminFlagDetailView.as_view(), name="admin-flag-detail"),
]
