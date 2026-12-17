
import mimetypes
import os
import sys
from pathlib import Path

import django
import mysql.connector
from dotenv import load_dotenv
from supabase import create_client
from django.db import connection, transaction


# Load backend environment variables
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()


# Configuration
BACKUP_DIR = BASE_DIR.parent / "backup" / "room-photos"
BUCKET_NAME = "room-photos"

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY")


def migrate_photos():
    mysql_connection = None

    try:
        # Validate configuration
        if not SUPABASE_URL or not SUPABASE_SECRET_KEY:
            raise ValueError(
                "SUPABASE_URL or SUPABASE_SECRET_KEY is missing from .env"
            )

        if not BACKUP_DIR.exists():
            raise FileNotFoundError(
                f"Photo backup folder not found: {BACKUP_DIR}"
            )

        print("Connecting to original MySQL database...")

        mysql_connection = mysql.connector.connect(
            host=os.getenv("MYSQL_HOST", "127.0.0.1"),
            port=int(os.getenv("MYSQL_PORT", "3306")),
            database=os.getenv("MYSQL_DATABASE"),
            user=os.getenv("MYSQL_USER"),
            password=os.getenv("MYSQL_PASSWORD"),
        )

        mysql_cursor = mysql_connection.cursor(dictionary=True)

        mysql_cursor.execute("""
            SELECT room_id, image_path
            FROM room_gallery_images
            ORDER BY room_id, image_path
        """)

        gallery_records = mysql_cursor.fetchall()
        mysql_cursor.close()

        print(f"Found {len(gallery_records)} gallery records.")

        if not gallery_records:
            print("No gallery records found.")
            return

        # Check that every referenced original photo exists.
        upload_items = []

        for record in gallery_records:
            room_id = record["room_id"]
            image_path = record["image_path"]

            filename = Path(image_path).name

            if not filename:
                raise ValueError(f"Invalid image path: {image_path}")

            local_file = BACKUP_DIR / str(room_id) / filename

            if not local_file.is_file():
                raise FileNotFoundError(
                    f"Missing photo for room {room_id}: {local_file}"
                )

            storage_path = f"{room_id}/{filename}"

            upload_items.append({
                "room_id": room_id,
                "old_path": image_path,
                "local_file": local_file,
                "storage_path": storage_path,
            })

        print("All referenced photographs exist in the backup.")
        print("Connecting to Supabase Storage...")

        supabase = create_client(
            SUPABASE_URL,
            SUPABASE_SECRET_KEY,
        )

        uploaded_items = []

        # Upload photographs
        for index, item in enumerate(upload_items, start=1):
            local_file = item["local_file"]
            storage_path = item["storage_path"]

            content_type = (
                mimetypes.guess_type(str(local_file))[0]
                or "application/octet-stream"
            )

            print(
                f"[{index}/{len(upload_items)}] "
                f"Uploading Room {item['room_id']}: "
                f"{local_file.name}"
            )

            with open(local_file, "rb") as photo:
                supabase.storage.from_(BUCKET_NAME).upload(
                    path=storage_path,
                    file=photo.read(),
                    file_options={
                        "content-type": content_type,
                        "upsert": "true",
                    },
                )

            public_url = supabase.storage.from_(
                BUCKET_NAME
            ).get_public_url(storage_path)

            uploaded_items.append({
                "room_id": item["room_id"],
                "old_path": item["old_path"],
                "public_url": public_url,
            })

        print("All referenced photographs uploaded.")

        # Update Supabase gallery paths only after uploads succeed.
        updated = 0

        with transaction.atomic(using="default"):
            with connection.cursor() as cursor:
                for item in uploaded_items:
                    cursor.execute("""
                        UPDATE public.room_gallery_images
                        SET image_path = %s
                        WHERE room_id = %s
                          AND image_path = %s
                    """, [
                        item["public_url"],
                        item["room_id"],
                        item["old_path"],
                    ])

                    if cursor.rowcount != 1:
                        raise RuntimeError(
                            "Expected exactly one gallery record "
                            f"for Room {item['room_id']}: "
                            f"{item['old_path']}. "
                            f"Updated rows: {cursor.rowcount}"
                        )

                    updated += cursor.rowcount

        # Final verification
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT COUNT(*)
                FROM public.room_gallery_images
                WHERE image_path LIKE 'https://%'
            """)

            public_url_count = cursor.fetchone()[0]

            cursor.execute("""
                SELECT COUNT(*)
                FROM public.room_gallery_images
            """)

            total_records = cursor.fetchone()[0]

        print("\nPHOTO MIGRATION COMPLETED!")
        print(f"Photographs uploaded: {len(uploaded_items)}")
        print(f"Gallery records updated: {updated}")
        print(f"Total gallery records: {total_records}")
        print(f"Records with public URLs: {public_url_count}")

    except Exception as error:
        print("\nPHOTO MIGRATION FAILED.")
        print(f"Error: {error}")
        sys.exit(1)

    finally:
        if mysql_connection and mysql_connection.is_connected():
            mysql_connection.close()


if __name__ == "__main__":
    migrate_photos()
