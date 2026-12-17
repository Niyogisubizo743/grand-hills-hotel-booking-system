
import uuid

from django.db import models


class Profile(models.Model):
    ROLE_CHOICES = [
        ("GUEST", "Guest"),
        ("RECEPTIONIST", "Receptionist"),
        ("ADMIN", "Administrator"),
    ]

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    legacy_user_id = models.BigIntegerField(
        unique=True,
        null=True,
        blank=True,
    )

    full_name = models.CharField(max_length=150)
    email = models.EmailField(max_length=255, unique=True)
    phone = models.CharField(max_length=30, null=True, blank=True)

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default="GUEST",
    )

    created_at = models.DateTimeField()

    class Meta:
        db_table = "profiles"
        managed = False

    def __str__(self):
        return f"{self.full_name} ({self.role})"
