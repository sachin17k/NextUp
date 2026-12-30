from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import (
    Comment,
    DeclineRequest,
    Domain,
    Notification,
    Project,
    StatusTransition,
    Submission,
    Task,
    TaskAssignment,
    User,
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "role", "approval_status", "domain", "is_active", "created_at")
    list_filter = ("role", "approval_status", "domain", "is_active")
    fieldsets = BaseUserAdmin.fieldsets + (
        ("Portal", {"fields": ("role", "approval_status", "domain", "approved_at", "approved_by", "rejection_reason")}),
    )


admin.site.register(Domain)
admin.site.register(Project)
admin.site.register(Task)
admin.site.register(TaskAssignment)
admin.site.register(Submission)
admin.site.register(Comment)
admin.site.register(DeclineRequest)
admin.site.register(StatusTransition)
admin.site.register(Notification)
