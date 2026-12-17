
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from hotel.views import (
    RoomListView,
    RoomAvailabilityView,
    GuestBookingListCreateView,
    OccupancyRateView,
)

from hotel.admin_views import AdminOverviewView
from hotel.receptionist_views import ReceptionistOverviewView


class HotelEndpointSecurityTests(SimpleTestCase):

    def setUp(self):
        self.factory = APIRequestFactory()

        self.guest = SimpleNamespace(
            is_authenticated=True,
            role="GUEST",
            profile=SimpleNamespace(id="guest-1"),
        )

        self.other_guest = SimpleNamespace(
            is_authenticated=True,
            role="GUEST",
            profile=SimpleNamespace(id="guest-2"),
        )

        self.receptionist = SimpleNamespace(
            is_authenticated=True,
            role="RECEPTIONIST",
            profile=SimpleNamespace(id="staff-1"),
        )

        self.admin = SimpleNamespace(
            is_authenticated=True,
            role="ADMIN",
            profile=SimpleNamespace(id="admin-1"),
        )

    def call_view(self, view, method="get", user=None, path="/"):
        request_method = getattr(self.factory, method)
        request = request_method(path)

        if user is not None:
            force_authenticate(request, user=user)

        return view.as_view()(request)

    def test_room_list_is_public(self):
        with patch("hotel.views.Room.objects") as rooms_mock:
            rooms_mock.prefetch_related.return_value.order_by.return_value = []

            response = self.call_view(
                RoomListView,
                path="/api/hotel/rooms/",
            )

        self.assertEqual(response.status_code, 200)

    def test_availability_endpoint_is_public(self):
        response = self.call_view(
            RoomAvailabilityView,
            path="/api/hotel/availability/",
        )

        self.assertEqual(response.status_code, 400)

    def test_guest_can_access_guest_booking_endpoint(self):
        bookings = MagicMock()
        bookings.count.return_value = 0
        bookings.select_related.return_value = bookings
        bookings.order_by.return_value = bookings

        with patch(
            "hotel.views.Booking.objects.filter",
            return_value=bookings,
        ):
            response = self.call_view(
                GuestBookingListCreateView,
                user=self.guest,
                path="/api/hotel/bookings/",
            )

        self.assertEqual(response.status_code, 200)

    def test_receptionist_cannot_access_guest_bookings(self):
        response = self.call_view(
            GuestBookingListCreateView,
            user=self.receptionist,
            path="/api/hotel/bookings/",
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_cannot_access_guest_booking_endpoint(self):
        response = self.call_view(
            GuestBookingListCreateView,
            user=self.admin,
            path="/api/hotel/bookings/",
        )

        self.assertEqual(response.status_code, 403)

    def test_guest_cannot_access_occupancy_analytics(self):
        response = self.call_view(
            OccupancyRateView,
            user=self.guest,
            path="/api/hotel/analytics/occupancy/",
        )

        self.assertEqual(response.status_code, 403)

    def test_receptionist_can_pass_occupancy_permission(self):
        request = self.factory.get(
            "/api/hotel/analytics/occupancy/"
        )
        force_authenticate(request, user=self.receptionist)

        response = OccupancyRateView.as_view()(request)

        self.assertEqual(response.status_code, 400)

    def test_guest_cannot_access_admin_overview(self):
        response = self.call_view(
            AdminOverviewView,
            user=self.guest,
            path="/api/hotel/admin/overview/",
        )

        self.assertEqual(response.status_code, 403)

    def test_receptionist_cannot_access_admin_overview(self):
        response = self.call_view(
            AdminOverviewView,
            user=self.receptionist,
            path="/api/hotel/admin/overview/",
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_can_pass_admin_overview_permission(self):
        request = self.factory.get(
            "/api/hotel/admin/overview/"
        )
        force_authenticate(request, user=self.admin)

        with patch(
            "hotel.admin_views.Room.objects"
        ) as rooms, patch(
            "hotel.admin_views.Booking.objects"
        ) as bookings, patch(
            "hotel.admin_views.Payment.objects"
        ) as payments, patch(
            "hotel.admin_views.Profile.objects"
        ) as profiles:

            rooms.filter.return_value.count.return_value = 0
            rooms.count.return_value = 0

            bookings.exclude.return_value.count.return_value = 0
            bookings.filter.return_value.count.return_value = 0
            bookings.count.return_value = 0
            bookings.select_related.return_value.order_by.return_value = []

            payments.filter.return_value.aggregate.return_value = {
                "total": None
            }
            payments.filter.return_value.count.return_value = 0

            profiles.filter.return_value.count.return_value = 0

            response = AdminOverviewView.as_view()(request)

        self.assertEqual(response.status_code, 200)

    def test_guest_cannot_access_receptionist_overview(self):
        response = self.call_view(
            ReceptionistOverviewView,
            user=self.guest,
            path="/api/hotel/receptionist/overview/",
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_cannot_access_receptionist_only_overview(self):
        response = self.call_view(
            ReceptionistOverviewView,
            user=self.admin,
            path="/api/hotel/receptionist/overview/",
        )

        self.assertEqual(response.status_code, 403)
