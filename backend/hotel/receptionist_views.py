from datetime import date
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.db.models import Count
from django.utils import timezone
from django.utils.dateparse import parse_date

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Profile
from accounts.permissions import IsReceptionist
from hotel.models import Booking, HotelSettings, Payment, Room


def error_response(message, http_status=status.HTTP_400_BAD_REQUEST):
    return Response(
        {"success": False, "message": message},
        status=http_status,
    )


def booking_payload(booking):
    guest = booking.guest
    room = booking.room
    payment = getattr(booking, "payment", None)

    return {
        "id": booking.id,
        "guest_id": str(guest.id),
        "guest_name": guest.full_name,
        "guest_email": guest.email,
        "guest_phone": guest.phone or "",
        "room_id": room.id,
        "room_number": room.room_number,
        "room_type": room.type,
        "check_in": booking.check_in.isoformat(),
        "check_out": booking.check_out.isoformat(),
        "nights": booking.nights,
        "total_price": str(booking.total_price),
        "status": booking.status,
        "created_at": (
            booking.created_at.isoformat()
            if booking.created_at else None
        ),
        "payment": None if payment is None else {
            "id": payment.id,
            "amount": str(payment.amount),
            "method": payment.method,
            "status": payment.status,
            "paid_at": (
                payment.paid_at.isoformat()
                if payment.paid_at else None
            ),
        },
    }


def validate_booking_dates(check_in_value, check_out_value):
    check_in = (
        check_in_value
        if isinstance(check_in_value, date)
        else parse_date(str(check_in_value or ""))
    )
    check_out = (
        check_out_value
        if isinstance(check_out_value, date)
        else parse_date(str(check_out_value or ""))
    )

    if not check_in or not check_out:
        return None, None, "Enter valid check-in and check-out dates."

    today = timezone.localdate()

    if check_in < today:
        return None, None, "Check-in date cannot be in the past."

    if check_out <= check_in:
        return None, None, "Check-out must be after check-in."

    try:
        settings = HotelSettings.objects.get(pk=1)
    except HotelSettings.DoesNotExist:
        return None, None, "Hotel booking settings have not been configured."

    if not settings.allow_same_day and check_in == today:
        return None, None, "Same-day bookings are currently not allowed."

    nights = (check_out - check_in).days

    if nights > settings.max_nights:
        return (
            None,
            None,
            f"Bookings cannot exceed {settings.max_nights} nights.",
        )

    return check_in, check_out, None


def room_has_conflict(room_id, check_in, check_out, exclude_booking_id=None):
    conflicts = Booking.objects.filter(
        room_id=room_id,
        check_in__lt=check_out,
        check_out__gt=check_in,
    ).exclude(status="cancelled")

    if exclude_booking_id is not None:
        conflicts = conflicts.exclude(pk=exclude_booking_id)

    return conflicts.exists()


class ReceptionistOverviewView(APIView):
    permission_classes = [IsReceptionist]

    def get(self, request):
        today = timezone.localdate()

        rooms = Room.objects.all()
        bookings = Booking.objects.select_related("room", "guest")

        occupied_room_ids = list(
            bookings.filter(status="checked_in")
            .values_list("room_id", flat=True)
        )

        arrival_qs = bookings.filter(
            check_in=today,
            status="confirmed",
        ).order_by("check_in")

        departure_qs = bookings.filter(
            check_out=today,
            status="checked_in",
        ).order_by("check_out")

        return Response({
            "success": True,
            "overview": {
                "total_rooms": rooms.count(),
                "available_rooms": (
                    rooms.exclude(status="maintenance")
                    .exclude(id__in=occupied_room_ids)
                    .count()
                ),
                "occupied_rooms": len(set(occupied_room_ids)),
                "maintenance_rooms": rooms.filter(
                    status="maintenance"
                ).count(),
                "arrivals_today": arrival_qs.count(),
                "departures_today": departure_qs.count(),
                "active_bookings": bookings.exclude(
                    status__in=["cancelled", "checked_out"]
                ).count(),
            },
            "arrivals": [
                booking_payload(booking)
                for booking in arrival_qs
            ],
            "departures": [
                booking_payload(booking)
                for booking in departure_qs
            ],
        })


class ReceptionistBookingListView(APIView):
    permission_classes = [IsReceptionist]

    def get(self, request):
        queryset = (
            Booking.objects
            .select_related("room", "guest")
            .order_by("-created_at")
        )

        return Response({
            "success": True,
            "count": queryset.count(),
            "bookings": [
                booking_payload(booking)
                for booking in queryset
            ],
        })

    def post(self, request):
        guest_id = request.data.get("guest_id")
        room_id = request.data.get("room_id")

        if not guest_id or not room_id:
            return error_response(
                "Select an existing guest and a room."
            )

        check_in, check_out, error = validate_booking_dates(
            request.data.get("check_in"),
            request.data.get("check_out"),
        )

        if error:
            return error_response(error)

        try:
            guest = Profile.objects.get(
                pk=guest_id,
                role="GUEST",
            )
        except (Profile.DoesNotExist, ValueError):
            return error_response(
                "The selected registered guest was not found.",
                status.HTTP_404_NOT_FOUND,
            )

        with transaction.atomic():
            try:
                room = Room.objects.select_for_update().get(pk=room_id)
            except (Room.DoesNotExist, ValueError):
                return error_response(
                    "The selected room was not found.",
                    status.HTTP_404_NOT_FOUND,
                )

            if room.status == "maintenance":
                return error_response(
                    "This room is currently under maintenance."
                )

            if room_has_conflict(room.id, check_in, check_out):
                return error_response(
                    "This room is already reserved for part or all of those dates."
                )

            nights = (check_out - check_in).days
            total_price = (
                Decimal(room.price_per_night) * Decimal(nights)
            )

            booking = Booking.objects.create(
                room=room,
                guest=guest,
                check_in=check_in,
                check_out=check_out,
                total_price=total_price,
                status="pending",
                created_at=timezone.now(),
            )

            booking.refresh_from_db()

        return Response(
            {
                "success": True,
                "message": "Reservation created successfully.",
                "booking": booking_payload(booking),
            },
            status=status.HTTP_201_CREATED,
        )


class ReceptionistBookingDetailView(APIView):
    permission_classes = [IsReceptionist]

   
    def patch(self, request, booking_id):
        with transaction.atomic():
            try:
                booking = (
                    Booking.objects
                    .select_for_update()
                    .get(pk=booking_id)
                )
            except Booking.DoesNotExist:
                return error_response(
                    "Reservation not found.",
                    status.HTTP_404_NOT_FOUND,
                )

            if booking.status not in ["pending", "confirmed"]:
                return error_response(
                    "Only pending or confirmed reservations can be edited."
                )

            payment = getattr(booking, "payment", None)
            if payment and payment.status == "paid":
                return error_response(
                    "A paid reservation cannot be edited."
                )

            room_id = request.data.get("room_id", booking.room_id)

            check_in_value = request.data.get(
                "check_in", booking.check_in.isoformat()
            )
            check_out_value = request.data.get(
                "check_out", booking.check_out.isoformat()
            )

            check_in, check_out, error = validate_booking_dates(
                check_in_value,
                check_out_value,
            )

            if error:
                return error_response(error)

            try:
                room_id = int(room_id)
            except (TypeError, ValueError):
                return error_response("Select a valid room.")

            # Lock the original and destination rooms in a consistent order.
            room_ids = sorted({booking.room_id, room_id})

            locked_rooms = {
                room.id: room
                for room in (
                    Room.objects
                    .select_for_update()
                    .filter(pk__in=room_ids)
                    .order_by("id")
                )
            }

            room = locked_rooms.get(room_id)

            if room is None:
                return error_response(
                    "The selected room was not found.",
                    status.HTTP_404_NOT_FOUND,
                )

            if room.status == "maintenance":
                return error_response(
                    "This room is currently under maintenance."
                )

            if room_has_conflict(
                room.id,
                check_in,
                check_out,
                exclude_booking_id=booking.id,
            ):
                return error_response(
                    "This room is already reserved for part or all of those dates."
                )

            nights = (check_out - check_in).days

            booking.room = room
            booking.check_in = check_in
            booking.check_out = check_out
            booking.total_price = (
                Decimal(room.price_per_night) * Decimal(nights)
            )

            booking.save(
                update_fields=[
                    "room",
                    "check_in",
                    "check_out",
                    "total_price",
                ]
            )

            booking.refresh_from_db()

        return Response({
            "success": True,
            "message": "Reservation updated successfully.",
            "booking": booking_payload(booking),
        })


class ReceptionistCancelBookingView(APIView):
    permission_classes = [IsReceptionist]

    def post(self, request, booking_id):
        with transaction.atomic():
            try:
                booking = (
                    Booking.objects
                    .select_for_update()
                    .select_related("room", "guest")
                    .get(pk=booking_id)
                )
            except Booking.DoesNotExist:
                return error_response(
                    "Reservation not found.",
                    status.HTTP_404_NOT_FOUND,
                )

            if booking.status not in ["pending", "confirmed"]:
                return error_response(
                    "Only pending or confirmed reservations can be cancelled."
                )

            payment = getattr(booking, "payment", None)
            if payment and payment.status == "paid":
                return error_response(
                    "This reservation has a recorded payment. Resolve the payment before cancelling."
                )

            booking.status = "cancelled"
            booking.save(update_fields=["status"])

        return Response({
            "success": True,
            "message": "Reservation cancelled successfully.",
            "booking": booking_payload(booking),
        })


class ReceptionistBookingStatusView(APIView):
    permission_classes = [IsReceptionist]

    def patch(self, request, booking_id):
        new_status = str(
            request.data.get("status", "")
        ).lower().strip()

        allowed = {"confirmed", "checked_in", "checked_out"}

        if new_status not in allowed:
            return error_response(
                "Invalid status. Use confirm, check-in or check-out."
            )

        with transaction.atomic():
            try:
                booking = (
                    Booking.objects
                    .select_for_update()
                    .select_related("room", "guest")
                    .get(pk=booking_id)
                )
            except Booking.DoesNotExist:
                return error_response(
                    "Reservation not found.",
                    status.HTTP_404_NOT_FOUND,
                )

            today = timezone.localdate()

            if new_status == "confirmed":
                if booking.status != "pending":
                    return error_response(
                        "Only pending reservations can be confirmed."
                    )

            elif new_status == "checked_in":
                if booking.status != "confirmed":
                    return error_response(
                        "Only confirmed reservations can be checked in."
                    )

                if booking.check_in > today:
                    return error_response(
                        "The guest's check-in date has not arrived yet."
                    )

                if booking.room.status == "maintenance":
                    return error_response(
                        "This room is marked for maintenance."
                    )

                conflict = Booking.objects.filter(
                    room_id=booking.room_id,
                    status="checked_in",
                ).exclude(pk=booking.pk).exists()

                if conflict:
                    return error_response(
                        "This room is already occupied."
                    )

            elif new_status == "checked_out":
                if booking.status != "checked_in":
                    return error_response(
                        "Only checked-in guests can be checked out."
                    )

                if booking.check_out > today:
                    return error_response(
                        "The guest's check-out date has not arrived yet."
                    )

            booking.status = new_status
            booking.save(update_fields=["status"])

        messages = {
            "confirmed": "Reservation confirmed successfully.",
            "checked_in": "Guest checked in successfully.",
            "checked_out": "Guest checked out successfully.",
        }

        return Response({
            "success": True,
            "message": messages[new_status],
            "booking": booking_payload(booking),
        })


class ReceptionistRoomListView(APIView):
    permission_classes = [IsReceptionist]

    def get(self, request):
        rooms = (
            Room.objects
            .prefetch_related("gallery_images")
            .order_by("room_number")
        )

        active_room_ids = set(
            Booking.objects.filter(status="checked_in")
            .values_list("room_id", flat=True)
        )

        rows = []

        for room in rooms:
            if room.status == "maintenance":
                current_status = "maintenance"
            elif room.id in active_room_ids:
                current_status = "occupied"
            else:
                current_status = "available"

            rows.append({
                "id": room.id,
                "room_number": room.room_number,
                "type": room.type,
                "capacity": room.capacity,
                "price_per_night": str(room.price_per_night),
                "description": room.description or "",
                "image": room.image or "",
                "gallery_images": [
                    image.image_path
                    for image in room.gallery_images.all()
                ],
                "status": current_status,
            })

        return Response({
            "success": True,
            "count": len(rows),
            "rooms": rows,
        })


class ReceptionistGuestListView(APIView):
    permission_classes = [IsReceptionist]

    def get(self, request):
        guests = (
            Profile.objects
            .filter(role="GUEST")
            .annotate(booking_count=Count("bookings"))
            .order_by("full_name")
        )

        rows = [
            {
                "id": str(guest.id),
                "full_name": guest.full_name,
                "email": guest.email,
                "phone": guest.phone or "",
                "booking_count": guest.booking_count,
            }
            for guest in guests
        ]

        return Response({
            "success": True,
            "count": len(rows),
            "guests": rows,
        })


class ReceptionistGuestDetailView(APIView):
    permission_classes = [IsReceptionist]

    def patch(self, request, guest_id):
        full_name = request.data.get("full_name")
        phone = request.data.get("phone")

        if full_name is None and phone is None:
            return error_response(
                "Provide a guest name or phone number to update."
            )

        try:
            guest = Profile.objects.get(
                pk=guest_id,
                role="GUEST",
            )
        except (Profile.DoesNotExist, ValueError):
            return error_response(
                "Guest not found.",
                status.HTTP_404_NOT_FOUND,
            )

        update_fields = []

        if full_name is not None:
            full_name = str(full_name).strip()

            if not full_name:
                return error_response("Guest name cannot be empty.")

            if len(full_name) > 150:
                return error_response(
                    "Guest name cannot exceed 150 characters."
                )

            guest.full_name = full_name
            update_fields.append("full_name")

        if phone is not None:
            phone = str(phone).strip()

            if len(phone) > 30:
                return error_response(
                    "Phone number cannot exceed 30 characters."
                )

            guest.phone = phone or None
            update_fields.append("phone")

        guest.save(update_fields=update_fields)

        return Response({
            "success": True,
            "message": "Guest details updated successfully.",
            "guest": {
                "id": str(guest.id),
                "full_name": guest.full_name,
                "email": guest.email,
                "phone": guest.phone or "",
            },
        })


class ReceptionistPaymentListView(APIView):
    permission_classes = [IsReceptionist]

    def get(self, request):
        bookings = (
            Booking.objects
            .select_related("room", "guest")
            .order_by("-created_at")
        )

        rows = []

        for booking in bookings:
            payment = getattr(booking, "payment", None)

            rows.append({
                "id": payment.id if payment else booking.id,
                "booking_id": booking.id,
                "guest_name": booking.guest.full_name,
                "room_number": booking.room.room_number,
                "amount": str(
                    payment.amount if payment else booking.total_price
                ),
                "method": payment.method if payment else None,
                "status": payment.status if payment else "pending",
            })

        return Response({
            "success": True,
            "count": len(rows),
            "payments": rows,
        })


class ReceptionistRecordPaymentView(APIView):
    permission_classes = [IsReceptionist]

    def post(self, request, booking_id):
        method = str(
            request.data.get("method", "Cash")
        ).strip()

        if method not in {"Cash", "Card", "MoMo"}:
            return error_response(
                "Choose Cash, Card or MoMo."
            )

        try:
            booking = (
                Booking.objects
                .select_related("room", "guest")
                .get(pk=booking_id)
            )
        except Booking.DoesNotExist:
            return error_response(
                "Reservation not found.",
                status.HTTP_404_NOT_FOUND,
            )

        if booking.status == "cancelled":
            return error_response(
                "Payment cannot be recorded for a cancelled reservation."
            )

        with transaction.atomic():
            payment, created = (
                Payment.objects.select_for_update().get_or_create(
                    booking=booking,
                    defaults={
                        "amount": booking.total_price,
                        "method": method,
                        "status": "paid",
                        "paid_at": timezone.now(),
                        "created_at": timezone.now(),
                    },
                )
            )

            if not created:
                if payment.status == "paid":
                    return error_response(
                        "This booking is already marked as paid."
                    )

                payment.amount = booking.total_price
                payment.method = method
                payment.status = "paid"
                payment.paid_at = timezone.now()

                payment.save(
                    update_fields=[
                        "amount",
                        "method",
                        "status",
                        "paid_at",
                    ]
                )

        return Response({
            "success": True,
            "message": (
                "Payment recorded as received. "
                "Please ensure the payment was actually collected."
            ),
            "payment": {
                "id": payment.id,
                "booking_id": booking.id,
                "amount": str(payment.amount),
                "method": payment.method,
                "status": payment.status,
            },
        })