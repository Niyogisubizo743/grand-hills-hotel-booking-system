
import os
import sys
from pathlib import Path

import django
import requests
from dotenv import load_dotenv
from supabase import create_client

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from hotel.models import Room

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY")
BUCKET_NAME = "room-photos"


def migrate_main_photos():
    if not SUPABASE_URL or not SUPABASE_SECRET_KEY:
        raise ValueError("Supabase settings are missing from .env")

    supabase = create_client(SUPABASE_URL, SUPABASE_SECRET_KEY)
    rooms = Room.objects.all().order_by("id")

    print(f"Found {rooms.count()} rooms.")

    migrated = 0

    for room in rooms:
        if not room.image:
            print(f"Skipping Room {room.room_number}: no main image.")
            continue

        if room.image.startswith(SUPABASE_URL):
            print(f"Skipping Room {room.room_number}: already migrated.")
            continue

        storage_path = f"main/{room.room_number}.jpg"

        print(
            f"Downloading and uploading Room "
            f"{room.room_number}..."
        )

        response = requests.get(room.image, timeout=45)
        response.raise_for_status()

        content_type = response.headers.get(
            "Content-Type", "image/jpeg"
        ).split(";")[0]

        if not content_type.startswith("image/"):
            raise ValueError(
                f"Room {room.room_number} did not return an image."
            )

        supabase.storage.from_(BUCKET_NAME).upload(
            path=storage_path,
            file=response.content,
            file_options={
                "content-type": content_type,
                "upsert": "true",
            },
        )

        public_url = supabase.storage.from_(
            BUCKET_NAME
        ).get_public_url(storage_path)

        room.image = public_url
        room.save(update_fields=["image"])

        migrated += 1
        print(f"Room {room.room_number}: uploaded successfully.")

    print("\nMAIN PHOTO MIGRATION COMPLETED!")
    print(f"Main photos migrated: {migrated}")


if __name__ == "__main__":
    try:
        migrate_main_photos()
    except Exception as error:
        print("\nMAIN PHOTO MIGRATION FAILED.")
        print(f"Error: {error}")
        sys.exit(1)
