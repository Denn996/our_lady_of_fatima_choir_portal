from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsApprovedMember(BasePermission):
    message = "Your choir member account must be approved by the admin to access downloads."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.is_approved or user.is_choir_admin)
        )


class IsChoirAdmin(BasePermission):
    message = "Only choir administrators can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_choir_admin)


class IsChoirAdminOrReadOnly(BasePermission):
    message = "Only choir administrators can modify this resource."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        return bool(user and user.is_authenticated and user.is_choir_admin)


class IsTeacherOrAdminOrReadOnly(BasePermission):
    message = "Only teachers/trainers or choir administrators can upload or modify music notes."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.can_access_member_portal
            and user.is_teacher
        )

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        if user.is_choir_admin:
            return True
        return bool(user.is_teacher and getattr(obj, "uploaded_by_id", None) == user.id)
