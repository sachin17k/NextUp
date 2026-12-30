from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Allow access only to authenticated active users with the admin role."""

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.is_admin_role
        )


class IsApprovedUser(BasePermission):
    """Allow access to active admins or approved active regular users."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and user.is_active):
            return False
        if user.is_admin_role:
            return True
        return user.approval_status == "approved"


class IsAssignmentOwnerOrAdmin(BasePermission):
    """Allow access only to the assignment's owner or an admin."""

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not (user and user.is_authenticated and user.is_active):
            return False
        if user.is_admin_role:
            return True
        return obj.assignee_id == user.id
