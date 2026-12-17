
from datetime import date

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsGuest, IsReceptionistOrAdmin
from hotel.models import Room, Booking, HotelSettings
from hotel.serializers import (
    RoomSerializer,
    BookingSerializer,
    BookingCreateSerializer,
)


class RoomListView(generics.ListAPIView):
    serializer_class = RoomSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return (
            Room.objects
            .prefetch_related("gallery_images")
            .order_by("room_number")
        )


class RoomAvailabilityView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        check_in_value = request.query_params.get("check_in")
        check_out_value = request.query_params.get("check_out")
        guests_value = request.query_params.get("guests")

        if not check_in_value or not check_out_value or not guests_value:
            return Response(
                {
                    "success": False,
                    "message": "Check-in, check-out and guests are required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            check_in = date.fromisoformat(check_in_value)
            check_out = date.fromisoformat(check_out_value)
        except ValueError:
            return Response(
                {
                    "success": False,
                    "message": "Dates must use YYYY-MM-DD format."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            guests = int(guests_value)
            if guests < 1:
                raise ValueError
        except (ValueError, TypeError):
            return Response(
                {
                    "success": False,
                    "message": "Guests must be a positive whole number."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        today = timezone.localdate()

        if check_in < today:
            return Response(
                {
                    "success": False,
                    "message": "Check-in date cannot be in the past."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if check_out <= check_in:
            return Response(
                {
                    "success": False,
                    "message": "Check-out must be after check-in."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        hotel_settings = HotelSettings.objects.filter(pk=1).first()

        if hotel_settings is None:
            return Response(
                {
                    "success": False,
                    "message": "Hotel booking settings are not configured."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        if not hotel_settings.allow_same_day and check_in == today:
            return Response(
                {
                    "success": False,
                    "message": "Same-day booking is not allowed."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        nights = (check_out - check_in).days

        if nights > hotel_settings.max_nights:
            return Response(
                {
                    "success": False,
                    "message": (
                        f"Bookings cannot exceed "
                        f"{hotel_settings.max_nights} nights."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        overlapping_bookings = Booking.objects.filter(
            check_in__lt=check_out,
            check_out__gt=check_in,
        ).exclude(
            status="cancelled"
        ).values_list(
            "room_id",
            flat=True,
        )

        available_rooms = (
            Room.objects
            .filter(capacity__gte=guests)
            .exclude(status="maintenance")
            .exclude(id__in=overlapping_bookings)
            .prefetch_related("gallery_images")
            .order_by("room_number")
        )

        serializer = RoomSerializer(available_rooms, many=True)

        return Response(
            {
                "success": True,
                "message": (
                    "Available rooms found."
                    if available_rooms.exists()
                    else "No rooms are available for the selected dates."
                ),
                "search": {
                    "check_in": check_in.isoformat(),
                    "check_out": check_out.isoformat(),
                    "nights": nights,
                    "guests": guests,
                },
                "count": available_rooms.count(),
                "rooms": serializer.data,
            },
            status=status.HTTP_200_OK,
        )


class GuestBookingListCreateView(APIView):
    permission_classes = [IsGuest]

    def get(self, request):
        bookings = (
            Booking.objects
            .filter(guest=request.user.profile)
            .select_related("room", "guest")
            .order_by("-created_at")
        )

        serializer = BookingSerializer(bookings, many=True)

        return Response(
            {
                "success": True,
                "count": bookings.count(),
                "bookings": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        serializer = BookingCreateSerializer(
            data=request.data,
            context={"request": request},
        )

        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "errors": serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            booking = serializer.save()
        except ValidationError as error:
            return Response(
                {"success": False, "errors": error.detail},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except IntegrityError:
            return Response(
                {
                    "success": False,
                    "message": (
                        "This room has just been booked for those dates. "
                        "Please select another room or dates."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        result = BookingSerializer(booking)

        return Response(
            {
                "success": True,
                "message": "Your booking was created successfully.",
                "booking": result.data,
            },
            status=status.HTTP_201_CREATED,
        )

class GuestBookingCancelView(APIView):
    permission_classes = [IsGuest]

    def post(self, request, booking_id):
        # Lock the booking row so cancellation cannot race with another
        # cancellation or a simultaneous status change.
        try:
            with transaction.atomic():
                try:
                    booking = (
                        Booking.objects
                        .select_for_update()
                        .select_related("room", "guest")
                        .get(
                            id=booking_id,
                            guest=request.user.profile,
                        )
                    )
                except Booking.DoesNotExist:
                    return Response(
                        {
                            "success": False,
                            "message": "Reservation not found.",
                        },
                        status=status.HTTP_404_NOT_FOUND,
                    )

                if booking.status == "cancelled":
                    return Response(
                        {
                            "success": False,
                            "message": "This reservation is already cancelled.",
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if booking.status in ["checked_in", "checked_out"]:
                    return Response(
                        {
                            "success": False,
                            "message": (
                                "This reservation cannot be cancelled "
                                "because it has already started or finished."
                            ),
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if booking.check_in <= timezone.localdate():
                    return Response(
                        {
                            "success": False,
                            "message": (
                                "Reservations can only be cancelled "
                                "before the check-in date."
                            ),
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                booking.status = "cancelled"
                booking.save(update_fields=["status"])

            return Response(
                {
                    "success": True,
                    "message": "Your reservation has been cancelled.",
                    "booking": BookingSerializer(booking).data,
                },
                status=status.HTTP_200_OK,
            )
        except IntegrityError:
            # A database constraint rejected an invalid concurrent update.
            return Response(
                {
                    "success": False,
                    "message": (
                        "The reservation could not be cancelled because "
                        "the booking changed concurrently. Please refresh "
                        "and try again."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )



class OccupancyRateView(APIView):
    """
    Occupancy for [from_date, to_date):
    occupied room-nights / non-maintenance room-nights * 100.
    """
    permission_classes = [IsReceptionistOrAdmin]

    def get(self, request):
        from_value = request.query_params.get("from_date")
        to_value = request.query_params.get("to_date")

        if not from_value or not to_value:
            return Response(
                {"success": False,
                 "message": "from_date and to_date are required (YYYY-MM-DD)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            from_date = date.fromisoformat(from_value)
            to_date = date.fromisoformat(to_value)
        except (TypeError, ValueError):
            return Response(
                {"success": False, "message": "Dates must use YYYY-MM-DD format."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if to_date <= from_date:
            return Response(
                {"success": False, "message": "to_date must be after from_date."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        from decimal import Decimal

        days = (to_date - from_date).days
        room_count = Room.objects.exclude(status="maintenance").count()
        possible_room_nights = room_count * days

        bookings = Booking.objects.filter(
            check_in__lt=to_date,
            check_out__gt=from_date,
            room__status__in=["available", "booked"],
        ).exclude(status="cancelled").only("check_in", "check_out")

        occupied_room_nights = 0
        for booking in bookings:
            clipped_start = max(booking.check_in, from_date)
            clipped_end = min(booking.check_out, to_date)
            occupied_room_nights += max(0, (clipped_end - clipped_start).days)

        percentage = (
            Decimal(occupied_room_nights) * Decimal("100")
            / Decimal(possible_room_nights)
            if possible_room_nights else Decimal("0")
        )

        return Response({
            "success": True,
            "occupancy": {
                "from_date": from_date.isoformat(),
                "to_date": to_date.isoformat(),
                "total_days": days,
                "total_rooms": room_count,
                "occupied_room_nights": occupied_room_nights,
                "possible_room_nights": possible_room_nights,
                "occupancy_rate": str(round(percentage, 2)),
            },
        })
