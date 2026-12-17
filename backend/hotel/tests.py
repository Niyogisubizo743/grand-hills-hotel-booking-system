from datetime import timedelta
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import patch
from datetime import date, timedelta
from django.test import SimpleTestCase
from django.utils import timezone
from rest_framework.test import APIRequestFactory, force_authenticate

from hotel.models import Booking, Room
from hotel.serializers import BookingCreateSerializer
from hotel.views import OccupancyRateView, RoomAvailabilityView


class RoomAvailabilityAPITests(SimpleTestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.view = RoomAvailabilityView.as_view()
        self.check_in = timezone.localdate() + timedelta(days=5)
        self.check_out = self.check_in + timedelta(days=2)

    def request(self, **params):
        return self.view(self.factory.get("/api/hotel/availability/", params))

    def test_missing_search_parameters_return_400(self):
        response = self.request()
        self.assertEqual(response.status_code, 400)

    def test_invalid_date_format_returns_400(self):
        response = self.request(
            check_in="not-a-date", check_out="2027-01-10", guests="1"
        )
        self.assertEqual(response.status_code, 400)

    def test_non_numeric_guest_count_returns_400(self):
        response = self.request(
            check_in=self.check_in.isoformat(),
            check_out=self.check_out.isoformat(),
            guests="two",
        )
        self.assertEqual(response.status_code, 400)

    def test_zero_guests_returns_400(self):
        response = self.request(
            check_in=self.check_in.isoformat(),
            check_out=self.check_out.isoformat(),
            guests="0",
        )
        self.assertEqual(response.status_code, 400)

    def test_checkout_before_or_equal_checkin_returns_400(self):
        response = self.request(
            check_in=self.check_in.isoformat(),
            check_out=self.check_in.isoformat(),
            guests="1",
        )
        self.assertEqual(response.status_code, 400)

    def test_missing_hotel_settings_returns_500(self):
        with patch("hotel.views.HotelSettings.objects.filter") as filter_mock:
            filter_mock.return_value.first.return_value = None
            response = self.request(
                check_in=self.check_in.isoformat(),
                check_out=self.check_out.isoformat(),
                guests="1",
            )
        self.assertEqual(response.status_code, 500)

    def test_same_day_booking_restriction_returns_400(self):
        settings = SimpleNamespace(allow_same_day=False, max_nights=25)
        with patch("hotel.views.HotelSettings.objects.filter") as filter_mock:
            filter_mock.return_value.first.return_value = settings
            response = self.request(
                check_in=timezone.localdate().isoformat(),
                check_out=(timezone.localdate() + timedelta(days=1)).isoformat(),
                guests="1",
            )
        self.assertEqual(response.status_code, 400)

    def test_booking_over_maximum_nights_returns_400(self):
        settings = SimpleNamespace(allow_same_day=True, max_nights=3)
        with patch("hotel.views.HotelSettings.objects.filter") as filter_mock:
            filter_mock.return_value.first.return_value = settings
            response = self.request(
                check_in=self.check_in.isoformat(),
                check_out=(self.check_in + timedelta(days=4)).isoformat(),
                guests="1",
            )
        self.assertEqual(response.status_code, 400)


class OccupancyRateAPITests(SimpleTestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.view = OccupancyRateView.as_view()
        self.admin = SimpleNamespace(is_authenticated=True, role="ADMIN")
        self.guest = SimpleNamespace(is_authenticated=True, role="GUEST")

    def get_response(self, user, params):
        request = self.factory.get("/api/hotel/analytics/occupancy/", params)
        if user is not None:
            force_authenticate(request, user=user)
        return self.view(request)

    def test_guest_cannot_access_occupancy_analytics(self):
        response = self.get_response(
            self.guest,
            {"from_date": "2027-01-01", "to_date": "2027-01-08"},
        )
        self.assertEqual(response.status_code, 403)

    def test_missing_occupancy_dates_return_400(self):
        response = self.get_response(self.admin, {})
        self.assertEqual(response.status_code, 400)

    def test_invalid_occupancy_date_format_returns_400(self):
        response = self.get_response(
            self.admin,
            {"from_date": "bad-date", "to_date": "2027-01-08"},
        )
        self.assertEqual(response.status_code, 400)

    def test_reversed_occupancy_date_range_returns_400(self):
        response = self.get_response(
            self.admin,
            {"from_date": "2027-01-09", "to_date": "2027-01-08"},
        )
        self.assertEqual(response.status_code, 400)
        
    def test_admin_occupancy_calculation_counts_booked_rooms(self):
        from unittest.mock import MagicMock

        admin = SimpleNamespace(is_authenticated=True, role="ADMIN")

        booking = SimpleNamespace(
            check_in=date(2027, 1, 2),
            check_out=date(2027, 1, 5),
        )

        with patch("hotel.views.Room.objects.exclude") as room_mock, \
             patch("hotel.views.Booking.objects.filter") as booking_mock:

            room_mock.return_value.count.return_value = 2
            booking_mock.return_value.exclude.return_value.only.return_value = [
                booking
            ]

            response = self.get_response(
                admin,
                {
                    "from_date": "2027-01-01",
                    "to_date": "2027-01-06",
                },
            )

        self.assertEqual(response.status_code, 200)

        occupancy = response.data["occupancy"]

        self.assertEqual(occupancy["total_days"], 5)
        self.assertEqual(occupancy["total_rooms"], 2)
        self.assertEqual(occupancy["possible_room_nights"], 10)
        self.assertEqual(occupancy["occupied_room_nights"], 3)
        self.assertEqual(occupancy["occupancy_rate"], "30.00")



class BookingCreateSerializerTests(SimpleTestCase):
    def setUp(self):
        self.check_in = timezone.localdate() + timedelta(days=10)
        self.check_out = self.check_in + timedelta(days=2)
        self.room = SimpleNamespace(
            id=12,
            status="available",
            capacity=2,
            price_per_night=Decimal("125.00"),
        )
        self.settings = SimpleNamespace(allow_same_day=True, max_nights=25)
        self.settings_patch = patch("hotel.serializers.HotelSettings.objects.filter")
        self.room_patch = patch("hotel.serializers.Room.objects.get")
        self.booking_patch = patch("hotel.serializers.Booking.objects.filter")
        self.settings_filter = self.settings_patch.start()
        self.room_get = self.room_patch.start()
        self.booking_filter = self.booking_patch.start()
        self.addCleanup(self.settings_patch.stop)
        self.addCleanup(self.room_patch.stop)
        self.addCleanup(self.booking_patch.stop)
        self.settings_filter.return_value.first.return_value = self.settings
        self.room_get.return_value = self.room
        self.booking_filter.return_value.exclude.return_value.exists.return_value = False

    def payload(self):
        return {
            "room_id": 12,
            "check_in": self.check_in.isoformat(),
            "check_out": self.check_out.isoformat(),
            "guests": 2,
        }

    def test_valid_booking_data_passes_validation(self):
        serializer = BookingCreateSerializer(data=self.payload())
        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertEqual(serializer.validated_data["nights"], 2)

    def test_overlapping_booking_is_rejected(self):
        self.booking_filter.return_value.exclude.return_value.exists.return_value = True
        serializer = BookingCreateSerializer(data=self.payload())
        self.assertFalse(serializer.is_valid())
        self.assertIn("room_id", serializer.errors)

    def test_missing_room_is_rejected(self):
        self.room_get.side_effect = Room.DoesNotExist
        serializer = BookingCreateSerializer(data=self.payload())
        self.assertFalse(serializer.is_valid())
        self.assertIn("room_id", serializer.errors)

    def test_server_calculates_total_using_room_price(self):
        profile = SimpleNamespace(id="test-profile")
        request = SimpleNamespace(user=SimpleNamespace(profile=profile))
        serializer = BookingCreateSerializer(
            data=self.payload(), context={"request": request}
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)

        locked_room = self.room
        with patch("hotel.serializers.Room.objects.select_for_update") as lock_mock, \
             patch("hotel.serializers.Booking.objects.create") as create_mock, \
             patch("hotel.serializers.transaction.atomic"):
            lock_mock.return_value.get.return_value = locked_room
            create_mock.return_value = SimpleNamespace(id=99)
            serializer.save()

        create_mock.assert_called_once()
        created_values = create_mock.call_args.kwargs
        self.assertEqual(created_values["total_price"], Decimal("250.00"))
        self.assertEqual(created_values["guest"], profile)
        lock_mock.return_value.get.assert_called_once_with(pk=12)



class GuestBookingCancellationTests(SimpleTestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.guest = SimpleNamespace(
            is_authenticated=True,
            role="GUEST",
            profile=SimpleNamespace(id="guest-1"),
        )

    def test_guest_booking_list_requires_guest_role(self):
        from hotel.views import GuestBookingListCreateView

        receptionist = SimpleNamespace(
            is_authenticated=True,
            role="RECEPTIONIST",
        )

        request = self.factory.get("/api/hotel/bookings/")
        force_authenticate(request, user=receptionist)

        response = GuestBookingListCreateView.as_view()(request)

        self.assertEqual(response.status_code, 403)

    def test_unknown_booking_returns_404(self):
        from hotel.views import GuestBookingCancelView
        from contextlib import nullcontext

        request = self.factory.post(
            "/api/hotel/bookings/999/cancel/"
        )
        force_authenticate(request, user=self.guest)

        with patch(
            "hotel.views.transaction.atomic",
            return_value=nullcontext(),
        ):
            with patch(
                "hotel.views.Booking.objects.select_for_update"
            ) as lock_mock:

                lock_mock.return_value.select_related.return_value.get.side_effect = (
                    Booking.DoesNotExist
                )

                response = GuestBookingCancelView.as_view()(
                    request,
                    booking_id=999,
                )

        self.assertEqual(response.status_code, 404)

class GuestBookingCreationAPITests(SimpleTestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.guest_profile = SimpleNamespace(id="guest-test-uuid")
        self.guest = SimpleNamespace(
            is_authenticated=True,
            role="GUEST",
            profile=self.guest_profile,
        )

    def test_successful_booking_creation_returns_201(self):
        from unittest.mock import MagicMock

        from hotel.views import GuestBookingListCreateView

        request = self.factory.post(
            "/api/hotel/bookings/",
            {
                "room_id": 12,
                "check_in": "2027-01-10",
                "check_out": "2027-01-12",
                "guests": 2,
            },
            format="json",
        )
        force_authenticate(request, user=self.guest)

        booking = SimpleNamespace(id=99)

        with patch("hotel.views.BookingCreateSerializer") as serializer_class, \
             patch("hotel.views.BookingSerializer") as result_serializer:

            serializer = MagicMock()
            serializer.is_valid.return_value = True
            serializer.save.return_value = booking
            serializer_class.return_value = serializer

            result_serializer.return_value.data = {
                "id": 99,
                "total_price": "250.00",
            }

            response = GuestBookingListCreateView.as_view()(request)

        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data["success"])
        self.assertEqual(response.data["booking"]["id"], 99)

        serializer_class.assert_called_once()
        context = serializer_class.call_args.kwargs["context"]
        self.assertEqual(context["request"].user.profile, self.guest_profile)
        serializer.save.assert_called_once()
