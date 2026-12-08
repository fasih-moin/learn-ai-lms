from django.contrib import admin

from .models import InstructorApplication, Notification, User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    ordering = ("email",)
    list_display = ("email", "display_name", "role", "is_staff", "is_active")
    search_fields = ("email", "display_name")
    list_filter = ("role", "is_staff", "is_active")
    readonly_fields = ("last_login", "date_joined")
    filter_horizontal = ("groups", "user_permissions")
    fieldsets = (
        (None, {"fields": ("email",)}),
        ("Profile", {"fields": ("display_name", "role", "avatar_url", "headline", "bio")}),
        (
            "Permissions",
            {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")},
        ),
        ("Important dates", {"fields": ("last_login", "date_joined")}),
    )


@admin.register(InstructorApplication)
class InstructorApplicationAdmin(admin.ModelAdmin):
    list_display = ("user", "expertise", "status", "created_at")
    list_filter = ("status",)
    search_fields = ("user__email", "expertise")


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("user", "message", "type", "is_read", "created_at")
    list_filter = ("type", "is_read")
