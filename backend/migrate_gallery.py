
import os
import sys

import django
import mysql.connector
from dotenv import load_dotenv
from django.db import connection, transaction


load_dotenv()

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()


def migrate_gallery():
    mysql_connection = None

    try:
        print("Connecting to original MySQL database...")

        mysql_connection = mysql.connector.connect(
            host=os.getenv("MYSQL_HOST", "127.0.0.1"),
            port=int(os.getenv("MYSQL_PORT", "3306")),
            database=os.getenv("MYSQL_DATABASE"),
            user=os.getenv("MYSQL_USER"),
            password=os.getenv("MYSQL_PASSWORD"),
        )

        print("MySQL connection successful.")

        mysql_cursor = mysql_connection.cursor(dictionary=True)

        mysql_cursor.execute("""
            SELECT room_id, image_path
            FROM room_gallery_images
            ORDER BY room_id, image_path
        """)

        images = mysql_cursor.fetchall()
        mysql_cursor.close()

        print(f"Found {len(images)} gallery records in MySQL.")

        if not images:
            print("No gallery records found. Migration stopped.")
            return

        # Assign a display order separately for each room.
        room_order = {}
        records = []

        for image in images:
            room_id = image["room_id"]

            room_order[room_id] = room_order.get(room_id, 0) + 1

            records.append((
                room_id,
                image["image_path"],
                room_order[room_id],
            ))

        insert_sql = """
            INSERT INTO public.room_gallery_images (
                room_id,
                image_path,
                display_order
            )
            SELECT %s, %s, %s
            WHERE NOT EXISTS (
                SELECT 1
                FROM public.room_gallery_images
                WHERE room_id = %s
                  AND image_path = %s
            )
        """

        inserted = 0

        with transaction.atomic(using="default"):
            with connection.cursor() as cursor:
                for room_id, image_path, display_order in records:
                    cursor.execute(
                        insert_sql,
                        [
                            room_id,
                            image_path,
                            display_order,
                            room_id,
                            image_path,
                        ],
                    )

                    inserted += cursor.rowcount

        print(f"New gallery records inserted: {inserted}")

        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT COUNT(*)
                FROM public.room_gallery_images
            """)

            total = cursor.fetchone()[0]

        print(f"Total gallery records in Supabase: {total}")

        if total >= len(images):
            print("SUCCESS: Gallery records transferred.")
        else:
            print("WARNING: Some gallery records may be missing.")

    except Exception as error:
        print("GALLERY MIGRATION FAILED.")
        print(f"Error: {error}")
        sys.exit(1)

    finally:
        if mysql_connection and mysql_connection.is_connected():
            mysql_connection.close()


if __name__ == "__main__":
    migrate_gallery()
