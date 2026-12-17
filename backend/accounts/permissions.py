
from rest_framework.permissions import BasePermission


class IsGuest(BasePermission):
    message = "Guest access is required."

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == "GUEST"
        )


class IsReceptionist(BasePermission):
    message = "Receptionist access is required."

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == "RECEPTIONIST"
        )


class IsAdmin(BasePermission):
    message = "Administrator access is required."

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == "ADMIN"
        )


class IsReceptionistOrAdmin(BasePermission):
    message = "Receptionist or administrator access is required."

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in ["RECEPTIONIST", "ADMIN"]
        )


class IsAdminOrReadOnly(BasePermission):
    message = "Only administrators can modify this information."

    def has_permission(self, request, view):
        if request.method in ["GET", "HEAD", "OPTIONS"]:
            return True

        return (
            request.user.is_authenticated
            and request.user.role == "ADMIN"
        )
