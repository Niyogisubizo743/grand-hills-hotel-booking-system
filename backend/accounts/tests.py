
from types import SimpleNamespace

from django.test import SimpleTestCase

from rest_framework.permissions import IsAuthenticated

from accounts.permissions import (
    IsGuest,
    IsReceptionist,
    IsAdmin,
    IsReceptionistOrAdmin,
    IsAdminOrReadOnly,
)


class PermissionTests(SimpleTestCase):

    def setUp(self):
        self.guest = SimpleNamespace(
            is_authenticated=True,
            role="GUEST",
        )

        self.receptionist = SimpleNamespace(
            is_authenticated=True,
            role="RECEPTIONIST",
        )

        self.admin = SimpleNamespace(
            is_authenticated=True,
            role="ADMIN",
        )

        self.anonymous = SimpleNamespace(
            is_authenticated=False,
            role=None,
        )

    def make_request(self, user, method="GET"):
        return SimpleNamespace(
            user=user,
            method=method,
        )

    def test_guest_permission(self):
        permission = IsGuest()

        self.assertTrue(
            permission.has_permission(
                self.make_request(self.guest), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.receptionist), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.admin), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.anonymous), None
            )
        )

    def test_receptionist_permission(self):
        permission = IsReceptionist()

        self.assertTrue(
            permission.has_permission(
                self.make_request(self.receptionist), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.guest), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.admin), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.anonymous), None
            )
        )

    def test_admin_permission(self):
        permission = IsAdmin()

        self.assertTrue(
            permission.has_permission(
                self.make_request(self.admin), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.guest), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.receptionist), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.anonymous), None
            )
        )

    def test_receptionist_or_admin_permission(self):
        permission = IsReceptionistOrAdmin()

        self.assertTrue(
            permission.has_permission(
                self.make_request(self.receptionist), None
            )
        )

        self.assertTrue(
            permission.has_permission(
                self.make_request(self.admin), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.guest), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.anonymous), None
            )
        )

    def test_admin_or_read_only_permission(self):
        permission = IsAdminOrReadOnly()

        # Public read-only requests are allowed.
        for method in ["GET", "HEAD", "OPTIONS"]:
            self.assertTrue(
                permission.has_permission(
                    self.make_request(self.anonymous, method), None
                )
            )

        # Only administrators can modify information.
        for method in ["POST", "PUT", "PATCH", "DELETE"]:
            self.assertTrue(
                permission.has_permission(
                    self.make_request(self.admin, method), None
                )
            )

            self.assertFalse(
                permission.has_permission(
                    self.make_request(self.guest, method), None
                )
            )

            self.assertFalse(
                permission.has_permission(
                    self.make_request(self.receptionist, method), None
                )
            )

            self.assertFalse(
                permission.has_permission(
                    self.make_request(self.anonymous, method), None
                )
            )

    def test_authenticated_permission_rejects_anonymous_users(self):
        permission = IsAuthenticated()

        self.assertTrue(
            permission.has_permission(
                self.make_request(self.admin), None
            )
        )

        self.assertFalse(
            permission.has_permission(
                self.make_request(self.anonymous), None
            )
        )
