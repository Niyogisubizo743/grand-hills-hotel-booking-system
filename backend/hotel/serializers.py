
from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from hotel.models import (
    Booking,
    HotelSettings,
    Room,
    RoomGalleryImage,
)


class RoomGalleryImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomGalleryImage
        fields = [
            "id",
            "image_path",
            "display_order",
        ]


class RoomSerializer(serializers.ModelSerializer):
    gallery_images = RoomGalleryImageSerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = Room
        fields = [
            "id",
            "room_number",
            "type",
            "capacity",
            "price_per_night",
            "description",
            "image",
            "status",
            "gallery_images",
        ]


class BookingSerializer(serializers.ModelSerializer):
    room_id = serializers.IntegerField(
        source="room.id",
        read_only=True,
    )
    room_number = serializers.CharField(
        source="room.room_number",
        read_only=True,
    )
    room_type = serializers.CharField(
        source="room.type",
        read_only=True,
    )
    guest_name = serializers.CharField(
        source="guest.full_name",
        read_only=True,
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "room_id",
            "room_number",
            "room_type",
            "guest_name",
            "check_in",
            "check_out",
            "nights",
            "total_price",
            "status",
            "created_at",
        ]
        read_only_fields = fields


class BookingCreateSerializer(serializers.Serializer):
    room_id = serializers.IntegerField()
    check_in = serializers.DateField()
    check_out = serializers.DateField()
    guests = serializers.IntegerField(
        min_value=1,
        default=1,
    )

    def validate(self, attrs):
        room_id = attrs["room_id"]
        check_in = attrs["check_in"]
        check_out = attrs["check_out"]
        guests = attrs["guests"]

        today = timezone.localdate()

        if check_in < today:
            raise serializers.ValidationError({
                "check_in": "Check-in date cannot be in the past."
            })

        if check_out <= check_in:
            raise serializers.ValidationError({
                "check_out": "Check-out must be after check-in."
            })

        settings = HotelSettings.objects.filter(pk=1).first()

        if settings is None:
            raise serializers.ValidationError(
                "Hotel booking settings are not configured."
            )

        if not settings.allow_same_day and check_in == today:
            raise serializers.ValidationError({
                "check_in": "Same-day booking is not allowed."
            })

        nights = (check_out - check_in).days

        if nights > settings.max_nights:
            raise serializers.ValidationError({
                "check_out": (
                    f"Bookings cannot exceed "
                    f"{settings.max_nights} nights."
                )
            })

        try:
            room = Room.objects.get(pk=room_id)
        except Room.DoesNotExist:
            raise serializers.ValidationError({
                "room_id": "The selected room does not exist."
            })

        if room.status == "maintenance":
            raise serializers.ValidationError({
                "room_id": "This room is currently under maintenance."
            })

        if guests > room.capacity:
            raise serializers.ValidationError({
                "guests": (
                    f"This room can accommodate a maximum "
                    f"of {room.capacity} guests."
                )
            })

        overlapping = Booking.objects.filter(
            room_id=room.id,
            check_in__lt=check_out,
            check_out__gt=check_in,
        ).exclude(
            status="cancelled"
        ).exists()

        if overlapping:
            raise serializers.ValidationError({
                "room_id": (
                    "This room is already booked for the selected dates."
                )
            })

        attrs["room"] = room
        attrs["nights"] = nights

        return attrs

    def create(self, validated_data):
        """
        Lock the room row and re-check availability inside one transaction.
        All booking creation/edit paths must lock this same Room row.
        """
        request = self.context["request"]
        room_id = validated_data["room"].id
        check_in = validated_data["check_in"]
        check_out = validated_data["check_out"]
        nights = (check_out - check_in).days

        with transaction.atomic():
            try:
                room = Room.objects.select_for_update().get(pk=room_id)
            except Room.DoesNotExist:
                raise serializers.ValidationError({
                    "room_id": "The selected room no longer exists."
                })

            if room.status == "maintenance":
                raise serializers.ValidationError({
                    "room_id": "This room is currently under maintenance."
                })

            if validated_data["guests"] > room.capacity:
                raise serializers.ValidationError({
                    "guests": (
                        f"This room can accommodate a maximum "
                        f"of {room.capacity} guests."
                    )
                })

            conflict = Booking.objects.filter(
                room_id=room.id,
                check_in__lt=check_out,
                check_out__gt=check_in,
            ).exclude(status="cancelled").exists()

            if conflict:
                raise serializers.ValidationError({
                    "room_id": (
                        "This room has just been booked for the selected dates. "
                        "Please choose another room or dates."
                    )
                })

            total_price = Decimal(room.price_per_night) * Decimal(nights)

            return Booking.objects.create(
                room=room,
                guest=request.user.profile,
                check_in=check_in,
                check_out=check_out,
                total_price=total_price,
                status="pending",
                created_at=timezone.now(),
            )
