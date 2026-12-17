
from django.db import models
from accounts.models import Profile


class Room(models.Model):
    ROOM_TYPES = [
        ("Single", "Single"),
        ("Double", "Double"),
        ("Suite", "Suite"),
    ]

    ROOM_STATUSES = [
        ("available", "Available"),
        ("booked", "Booked"),
        ("maintenance", "Maintenance"),
    ]

    id = models.BigAutoField(primary_key=True)
    room_number = models.CharField(max_length=20, unique=True)
    type = models.CharField(max_length=20, choices=ROOM_TYPES)
    capacity = models.IntegerField()
    price_per_night = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField(null=True, blank=True)
    image = models.TextField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=ROOM_STATUSES,
        default="available",
    )
    created_at = models.DateTimeField()

    class Meta:
        db_table = "rooms"
        managed = False

    def __str__(self):
        return f"Room {self.room_number}"


class Booking(models.Model):
    BOOKING_STATUSES = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("checked_in", "Checked In"),
        ("checked_out", "Checked Out"),
        ("cancelled", "Cancelled"),
    ]

    id = models.BigAutoField(primary_key=True)
    room = models.ForeignKey(
        Room,
        on_delete=models.DO_NOTHING,
        db_column="room_id",
        related_name="bookings",
    )
    guest = models.ForeignKey(
        Profile,
        on_delete=models.DO_NOTHING,
        db_column="guest_id",
        related_name="bookings",
    )
    check_in = models.DateField()
    check_out = models.DateField()
    nights = models.GeneratedField(
        expression=models.F("check_out") - models.F("check_in"),
        output_field=models.IntegerField(),
        db_persist=True,
    )
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(
        max_length=20,
        choices=BOOKING_STATUSES,
        default="pending",
    )
    created_at = models.DateTimeField()

    class Meta:
        db_table = "bookings"
        managed = False

    def __str__(self):
        return f"Booking {self.id} - Room {self.room.room_number}"


class Payment(models.Model):
    PAYMENT_METHODS = [
        ("Card", "Card"),
        ("Cash", "Cash"),
        ("MoMo", "Mobile Money"),
    ]

    PAYMENT_STATUSES = [
        ("pending", "Pending"),
        ("paid", "Paid"),
        ("failed", "Failed"),
    ]

    id = models.BigAutoField(primary_key=True)
    booking = models.OneToOneField(
        Booking,
        on_delete=models.DO_NOTHING,
        db_column="booking_id",
        related_name="payment",
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    method = models.CharField(
        max_length=20,
        choices=PAYMENT_METHODS,
        null=True,
        blank=True,
    )
    status = models.CharField(
        max_length=20,
        choices=PAYMENT_STATUSES,
        default="pending",
        null=True,
        blank=True,
    )
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField()

    class Meta:
        db_table = "payments"
        managed = False

    def __str__(self):
        return f"Payment {self.id} - Booking {self.booking_id}"


class Review(models.Model):
    id = models.BigAutoField(primary_key=True)
    room = models.ForeignKey(
        Room,
        on_delete=models.DO_NOTHING,
        db_column="room_id",
        related_name="reviews",
    )
    guest = models.ForeignKey(
        Profile,
        on_delete=models.DO_NOTHING,
        db_column="guest_id",
        related_name="reviews",
    )
    rating = models.IntegerField()
    comment = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField()

    class Meta:
        db_table = "reviews"
        managed = False
        unique_together = (("room", "guest"),)

    def __str__(self):
        return f"Review {self.id} - {self.rating}/5"


class RoomGalleryImage(models.Model):
    id = models.BigAutoField(primary_key=True)
    room = models.ForeignKey(
        Room,
        on_delete=models.CASCADE,
        db_column="room_id",
        related_name="gallery_images",
    )
    image_path = models.TextField()
    display_order = models.IntegerField(default=1)
    created_at = models.DateTimeField()

    class Meta:
        db_table = "room_gallery_images"
        managed = False
        ordering = ["display_order", "id"]

    def __str__(self):
        return f"Gallery image for Room {self.room.room_number}"


class HotelSettings(models.Model):
    id = models.IntegerField(primary_key=True, default=1)
    max_nights = models.IntegerField(default=30)
    allow_same_day = models.BooleanField(default=True)
    updated_at = models.DateTimeField()

    class Meta:
        db_table = "hotel_settings"
        managed = False

    def __str__(self):
        return "Grand Hills Hotel Settings"
