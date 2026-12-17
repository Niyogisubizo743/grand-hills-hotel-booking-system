
import os
import sys

import django
import mysql.connector
from dotenv import load_dotenv
from django.db import connection, transaction


# Load environment variables
load_dotenv()

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()


def migrate_rooms():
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

        # Read all original rooms
        mysql_cursor = mysql_connection.cursor(dictionary=True)

        mysql_cursor.execute("""
            SELECT
                id,
                room_number,
                type,
                capacity,
                price,
                description,
                image,
                status
            FROM rooms
            ORDER BY id
        """)

        rooms = mysql_cursor.fetchall()
        mysql_cursor.close()

        print(f"Found {len(rooms)} rooms in MySQL.")

        if not rooms:
            print("No rooms found. Migration stopped.")
            return

        # Write rooms into Supabase PostgreSQL
        insert_sql = """
            INSERT INTO public.rooms (
                id,
                room_number,
                type,
                capacity,
                price_per_night,
                description,
                image,
                status
            )
            VALUES (
                %s, %s, %s, %s, %s, %s, %s, %s
            )
            ON CONFLICT (id)
            DO UPDATE SET
                room_number = EXCLUDED.room_number,
                type = EXCLUDED.type,
                capacity = EXCLUDED.capacity,
                price_per_night = EXCLUDED.price_per_night,
                description = EXCLUDED.description,
                image = EXCLUDED.image,
                status = EXCLUDED.status
        """

        values = [
            (
                room["id"],
                room["room_number"],
                room["type"],
                room["capacity"],
                room["price"],
                room["description"],
                room["image"],
                room["status"],
            )
            for room in rooms
        ]

        with transaction.atomic(using="default"):
            with connection.cursor() as cursor:
                cursor.executemany(insert_sql, values)

                # Synchronize the PostgreSQL auto-increment sequence
                cursor.execute("""
                    SELECT setval(
                        pg_get_serial_sequence('public.rooms', 'id'),
                        (SELECT MAX(id) FROM public.rooms),
                        true
                    )
                """)

        print("Room migration completed successfully!")

        # Verify the destination
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT COUNT(*) FROM public.rooms"
            )
            total = cursor.fetchone()[0]

        print(f"Total rooms now in Supabase: {total}")

        if total == len(rooms):
            print("SUCCESS: All rooms have been transferred.")
        else:
            print("WARNING: Check the source and destination counts.")

    except Exception as error:
        print("MIGRATION FAILED.")
        print(f"Error: {error}")
        sys.exit(1)

    finally:
        if mysql_connection and mysql_connection.is_connected():
            mysql_connection.close()


if __name__ == "__main__":
    migrate_rooms()
