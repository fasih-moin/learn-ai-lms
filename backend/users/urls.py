from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from . import views

urlpatterns = [
    path("auth/register/", views.RegisterView.as_view(), name="auth-register"),
    path("auth/login/", views.LoginView.as_view(), name="auth-login"),
    path("auth/me/", views.MeView.as_view(), name="auth-me"),
    path("auth/logout/", views.LogoutView.as_view(), name="auth-logout"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path(
        "auth/password/change/",
        views.PasswordChangeView.as_view(),
        name="password-change",
    ),
    path(
        "auth/password/reset/",
        views.PasswordResetRequestView.as_view(),
        name="password-reset",
    ),
    path(
        "auth/password/reset/confirm/",
        views.PasswordResetConfirmView.as_view(),
        name="password-reset-confirm",
    ),
    path("notifications/", views.NotificationListView.as_view(), name="notifications"),
    path(
        "notifications/read/",
        views.NotificationReadView.as_view(),
        name="notifications-read",
    ),
    path(
        "instructor-applications/me/",
        views.MyInstructorApplicationView.as_view(),
        name="instructor-application-me",
    ),
    path("admin/stats/", views.AdminStatsView.as_view(), name="admin-stats"),
    path("admin/users/", views.AdminUserListView.as_view(), name="admin-users"),
    path(
        "admin/users/<int:pk>/",
        views.AdminUserDetailView.as_view(),
        name="admin-user-detail",
    ),
    path(
        "admin/instructor-applications/",
        views.AdminApplicationListView.as_view(),
        name="admin-applications",
    ),
    path(
        "admin/instructor-applications/<int:pk>/",
        views.AdminApplicationDetailView.as_view(),
        name="admin-application-detail",
    ),
]
