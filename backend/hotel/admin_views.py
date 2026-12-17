
from datetime import date
from decimal import Decimal, InvalidOperation

from django.db import IntegrityError
from django.db.models import Count, Sum
from django.utils import timezone

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Profile
from accounts.permissions import IsAdmin

from hotel.models import (
    Room,
    Booking,
    Payment,
    Review,
    RoomGalleryImage,
    HotelSettings,
)


class AdminBaseView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]


def room_data(room):
    return {
        "id": room.id,
        "room_number": room.room_number,
        "type": room.type,
        "capacity": room.capacity,
        "price_per_night": str(room.price_per_night),
        "description": room.description,
        "image": room.image,
        "status": room.status,
        "gallery_images": [
            {
                "id": image.id,
                "image_path": image.image_path,
                "display_order": image.display_order,
            }
            for image in room.gallery_images.all()
        ],
    }


def booking_data(booking):
    return {
        "id": booking.id,
        "room_id": booking.room_id,
        "room_number": booking.room.room_number,
        "room_type": booking.room.type,
        "guest_id": str(booking.guest_id),
        "guest_name": booking.guest.full_name,
        "guest_email": booking.guest.email,
        "guest_phone": booking.guest.phone,
        "check_in": booking.check_in.isoformat(),
        "check_out": booking.check_out.isoformat(),
        "nights": booking.nights,
        "total_price": str(booking.total_price),
        "status": booking.status,
        "created_at": booking.created_at.isoformat(),
    }


def payment_data(payment):
    booking = payment.booking
    return {
        "id": payment.id,
        "booking_id": booking.id,
        "guest_name": booking.guest.full_name,
        "guest_email": booking.guest.email,
        "room_number": booking.room.room_number,
        "amount": str(payment.amount),
        "method": payment.method,
        "status": payment.status,
        "paid_at": (
            payment.paid_at.isoformat()
            if payment.paid_at else None
        ),
        "created_at": payment.created_at.isoformat(),
    }


class AdminOverviewView(AdminBaseView):
    def get(self, request):
        today = timezone.localdate()

        rooms = Room.objects.all()
        bookings = Booking.objects.all()
        payments = Payment.objects.all()

        total_rooms = rooms.count()
        available_rooms = rooms.filter(status="available").count()
        maintenance_rooms = rooms.filter(status="maintenance").count()

        active_bookings = bookings.exclude(
            status__in=["cancelled", "checked_out"]
        ).count()

        today_checkins = bookings.filter(
            check_in=today,
            status__in=["confirmed", "checked_in"],
        ).count()

        today_checkouts = bookings.filter(
            check_out=today,
            status__in=["confirmed", "checked_in"],
        ).count()

        paid_revenue = payments.filter(
            status="paid"
        ).aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

        pending_payments = payments.filter(status="pending").count()

        recent_bookings = (
            bookings
            .select_related("room", "guest")
            .order_by("-created_at")[:8]
        )

        return Response({
            "success": True,
            "overview": {
                "total_rooms": total_rooms,
                "available_rooms": available_rooms,
                "maintenance_rooms": maintenance_rooms,
                "booked_rooms": rooms.filter(status="booked").count(),
                "total_bookings": bookings.count(),
                "active_bookings": active_bookings,
                "total_guests": Profile.objects.filter(
                    role="GUEST"
                ).count(),
                "total_staff": Profile.objects.filter(
                    role="RECEPTIONIST"
                ).count(),
                "paid_revenue": str(paid_revenue),
                "pending_payments": pending_payments,
                "today_checkins": today_checkins,
                "today_checkouts": today_checkouts,
            },
            "recent_bookings": [
                booking_data(booking)
                for booking in recent_bookings
            ],
        })


class AdminBookingListView(AdminBaseView):
    def get(self, request):
        bookings = (
            Booking.objects
            .select_related("room", "guest")
            .order_by("-created_at")
        )

        booking_status = request.query_params.get("status")
        search = request.query_params.get("search")

        if booking_status:
            bookings = bookings.filter(status=booking_status)

        if search:
            bookings = bookings.filter(
                guest__full_name__icontains=search
            ) | bookings.filter(
                guest__email__icontains=search
            ) | bookings.filter(
                room__room_number__icontains=search
            )

        return Response({
            "success": True,
            "count": bookings.count(),
            "bookings": [
                booking_data(booking)
                for booking in bookings
            ],
        })


class AdminBookingDetailView(AdminBaseView):
    def patch(self, request, booking_id):
        try:
            booking = Booking.objects.select_related(
                "room", "guest"
            ).get(id=booking_id)
        except Booking.DoesNotExist:
            return Response(
                {"success": False, "message": "Booking not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        new_status = request.data.get("status")

        allowed_statuses = [
            "pending",
            "confirmed",
            "checked_in",
            "checked_out",
            "cancelled",
        ]

        if new_status not in allowed_statuses:
            return Response(
                {
                    "success": False,
                    "message": "Invalid booking status.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = new_status
        booking.save(update_fields=["status"])

        return Response({
            "success": True,
            "message": "Booking updated successfully.",
            "booking": booking_data(booking),
        })


class AdminRoomListCreateView(AdminBaseView):
    def get(self, request):
        rooms = Room.objects.prefetch_related(
            "gallery_images"
        ).order_by("room_number")

        return Response({
            "success": True,
            "count": rooms.count(),
            "rooms": [room_data(room) for room in rooms],
        })

    def post(self, request):
        data = request.data

        room_number = str(data.get("room_number", "")).strip()
        room_type = data.get("type")
        capacity = data.get("capacity")
        price = data.get("price_per_night")

        if not room_number or not room_type or capacity is None or price is None:
            return Response(
                {
                    "success": False,
                    "message": (
                        "Room number, type, capacity and price are required."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if Room.objects.filter(room_number=room_number).exists():
            return Response(
                {
                    "success": False,
                    "message": "This room number already exists.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            capacity = int(capacity)
            price = Decimal(str(price))

            if capacity < 1 or price < 0:
                raise ValueError

        except (ValueError, TypeError, InvalidOperation):
            return Response(
                {
                    "success": False,
                    "message": "Enter a valid capacity and room price.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if room_type not in ["Single", "Double", "Suite"]:
            return Response(
                {
                    "success": False,
                    "message": "Invalid room type.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        room_status = data.get("status", "available")

        if room_status not in ["available", "booked", "maintenance"]:
            return Response(
                {
                    "success": False,
                    "message": "Invalid room status.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            room = Room.objects.create(
                room_number=room_number,
                type=room_type,
                capacity=capacity,
                price_per_night=price,
                description=data.get("description", ""),
                image=data.get("image", ""),
                status=room_status,
                created_at=timezone.now(),
            )
        except IntegrityError:
            return Response(
                {
                    "success": False,
                    "message": "Unable to create this room.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "success": True,
                "message": "Room created successfully.",
                "room": room_data(room),
            },
            status=status.HTTP_201_CREATED,
        )


class AdminRoomDetailView(AdminBaseView):
    def get_room(self, room_id):
        try:
            return Room.objects.prefetch_related(
                "gallery_images"
            ).get(id=room_id)
        except Room.DoesNotExist:
            return None

    def get(self, request, room_id):
        room = self.get_room(room_id)

        if room is None:
            return Response(
                {"success": False, "message": "Room not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({"success": True, "room": room_data(room)})

    def patch(self, request, room_id):
        room = self.get_room(room_id)

        if room is None:
            return Response(
                {"success": False, "message": "Room not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        data = request.data
        allowed_fields = [
            "room_number",
            "type",
            "capacity",
            "price_per_night",
            "description",
            "image",
            "status",
        ]

        for field in allowed_fields:
            if field not in data:
                continue

            value = data[field]

            if field == "capacity":
                try:
                    value = int(value)
                    if value < 1:
                        raise ValueError
                except (ValueError, TypeError):
                    return Response(
                        {"success": False, "message": "Invalid capacity."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

            if field == "price_per_night":
                try:
                    value = Decimal(str(value))
                    if value < 0:
                        raise ValueError
                except (ValueError, TypeError, InvalidOperation):
                    return Response(
                        {"success": False, "message": "Invalid room price."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

            if field == "type" and value not in ["Single", "Double", "Suite"]:
                return Response(
                    {"success": False, "message": "Invalid room type."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if field == "status" and value not in [
                "available", "booked", "maintenance"
            ]:
                return Response(
                    {"success": False, "message": "Invalid room status."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            setattr(room, field, value)

        room.save()

        return Response({
            "success": True,
            "message": "Room updated successfully.",
            "room": room_data(room),
        })

    def delete(self, request, room_id):
        room = self.get_room(room_id)

        if room is None:
            return Response(
                {"success": False, "message": "Room not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if Booking.objects.filter(room=room).exists():
            return Response(
                {
                    "success": False,
                    "message": (
                        "This room has booking history and cannot be deleted. "
                        "Set its status to maintenance instead."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        room.delete()

        return Response({
            "success": True,
            "message": "Room deleted successfully.",
        })


class AdminGuestListView(AdminBaseView):
    def get(self, request):
        guests = Profile.objects.filter(
            role="GUEST"
        ).order_by("full_name")

        search = request.query_params.get("search")

        if search:
            guests = guests.filter(
                full_name__icontains=search
            ) | guests.filter(
                email__icontains=search
            )

        results = []

        for guest in guests:
            results.append({
                "id": str(guest.id),
                "full_name": guest.full_name,
                "email": guest.email,
                "phone": guest.phone,
                "role": guest.role,
                "booking_count": Booking.objects.filter(
                    guest=guest
                ).count(),
            })

        return Response({
            "success": True,
            "count": len(results),
            "guests": results,
        })


class AdminStaffListView(AdminBaseView):
    def get(self, request):
        staff = Profile.objects.filter(
            role="RECEPTIONIST"
        ).order_by("full_name")

        return Response({
            "success": True,
            "count": staff.count(),
            "staff": [
                {
                    "id": str(member.id),
                    "full_name": member.full_name,
                    "email": member.email,
                    "phone": member.phone,
                    "role": member.role,
                }
                for member in staff
            ],
        })


class AdminPaymentListView(AdminBaseView):
    def get(self, request):
        payments = Payment.objects.select_related(
            "booking__room",
            "booking__guest",
        ).order_by("-created_at")

        payment_status = request.query_params.get("status")

        if payment_status:
            payments = payments.filter(status=payment_status)

        return Response({
            "success": True,
            "count": payments.count(),
            "payments": [
                payment_data(payment)
                for payment in payments
            ],
        })


class AdminPaymentDetailView(AdminBaseView):
    def patch(self, request, payment_id):
        try:
            payment = Payment.objects.select_related(
                "booking__room",
                "booking__guest",
            ).get(id=payment_id)
        except Payment.DoesNotExist:
            return Response(
                {"success": False, "message": "Payment not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        new_status = request.data.get("status")
        new_method = request.data.get("method")

        if new_status is not None:
            if new_status not in ["pending", "paid", "failed"]:
                return Response(
                    {"success": False, "message": "Invalid payment status."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            payment.status = new_status

            if new_status == "paid" and payment.paid_at is None:
                payment.paid_at = timezone.now()

        if new_method is not None:
            if new_method not in ["Card", "Cash", "MoMo"]:
                return Response(
                    {"success": False, "message": "Invalid payment method."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            payment.method = new_method

        payment.save()

        return Response({
            "success": True,
            "message": "Payment updated successfully.",
            "payment": payment_data(payment),
        })


class AdminReportsView(AdminBaseView):
    def get(self, request):
        today = timezone.localdate()

        bookings = Booking.objects.all()
        payments = Payment.objects.filter(status="paid")

        monthly_bookings = bookings.filter(
            created_at__year=today.year,
            created_at__month=today.month,
        )

        monthly_revenue = payments.filter(
            paid_at__year=today.year,
            paid_at__month=today.month,
        ).aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

        booking_statuses = bookings.values(
            "status"
        ).annotate(total=Count("id")).order_by("status")

        room_types = Room.objects.values(
            "type"
        ).annotate(total=Count("id")).order_by("type")

        return Response({
            "success": True,
            "report": {
                "year": today.year,
                "month": today.month,
                "total_bookings": bookings.count(),
                "monthly_bookings": monthly_bookings.count(),
                "total_paid_revenue": str(
                    payments.aggregate(total=Sum("amount"))["total"]
                    or Decimal("0.00")
                ),
                "monthly_paid_revenue": str(monthly_revenue),
                "booking_statuses": list(booking_statuses),
                "room_types": list(room_types),
            },
        })


class AdminSettingsView(AdminBaseView):
    def get(self, request):
        settings = HotelSettings.objects.filter(pk=1).first()

        if settings is None:
            return Response(
                {
                    "success": False,
                    "message": "Hotel settings were not found.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({
            "success": True,
            "settings": {
                "id": settings.id,
                "max_nights": settings.max_nights,
                "allow_same_day": settings.allow_same_day,
                "updated_at": settings.updated_at.isoformat(),
            },
        })

    def patch(self, request):
        settings = HotelSettings.objects.filter(pk=1).first()

        if settings is None:
            return Response(
                {
                    "success": False,
                    "message": "Hotel settings were not found.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if "max_nights" in request.data:
            try:
                max_nights = int(request.data["max_nights"])
                if max_nights < 1:
                    raise ValueError
            except (ValueError, TypeError):
                return Response(
                    {
                        "success": False,
                        "message": "Maximum nights must be a positive number.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            settings.max_nights = max_nights

        if "allow_same_day" in request.data:
            value = request.data["allow_same_day"]

            if not isinstance(value, bool):
                return Response(
                    {
                        "success": False,
                        "message": "allow_same_day must be true or false.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            settings.allow_same_day = value

        settings.updated_at = timezone.now()
        settings.save()

        return Response({
            "success": True,
            "message": "Hotel settings updated successfully.",
            "settings": {
                "id": settings.id,
                "max_nights": settings.max_nights,
                "allow_same_day": settings.allow_same_day,
                "updated_at": settings.updated_at.isoformat(),
            },
        })


class AdminRoomGalleryView(AdminBaseView):
    def post(self, request, room_id):
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response(
                {"success": False, "message": "Room not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        image_path = request.data.get("image_path")

        if not image_path:
            return Response(
                {
                    "success": False,
                    "message": "An image path is required.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        image = RoomGalleryImage.objects.create(
            room=room,
            image_path=image_path,
            display_order=int(
                request.data.get("display_order", 1)
            ),
            created_at=timezone.now(),
        )

        return Response(
            {
                "success": True,
                "message": "Gallery image added successfully.",
                "image": {
                    "id": image.id,
                    "image_path": image.image_path,
                    "display_order": image.display_order,
                },
            },
            status=status.HTTP_201_CREATED,
        )

    def delete(self, request, room_id):
        image_id = request.query_params.get("image_id")

        if not image_id:
            return Response(
                {
                    "success": False,
                    "message": "An image_id is required.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        deleted, _ = RoomGalleryImage.objects.filter(
            id=image_id,
            room_id=room_id,
        ).delete()

        if not deleted:
            return Response(
                {
                    "success": False,
                    "message": "Gallery image not found.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({
            "success": True,
            "message": "Gallery image deleted successfully.",
        })
