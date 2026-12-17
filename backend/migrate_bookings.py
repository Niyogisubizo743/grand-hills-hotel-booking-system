
import os
import sys
from pathlib import Path

import django
import mysql.connector
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.db import connection, transaction

VALID_STATUSES = {
    "pending",
    "confirmed",
    "checked_in",
    "checked_out",
    "cancelled",
}


def migrate_bookings():
    mysql_connection = None

    try:
        print("Connecting to original MySQL database...")

        mysql_connection = mysql.connector.connect(
            host=os.getenv("MYSQL_HOST"),
            port=int(os.getenv("MYSQL_PORT", "3306")),
            database=os.getenv("MYSQL_DATABASE"),
            user=os.getenv("MYSQL_USER"),
            password=os.getenv("MYSQL_PASSWORD"),
        )

        mysql_cursor = mysql_connection.cursor(dictionary=True)

        mysql_cursor.execute("""
            SELECT
                b.id,
                b.room_id,
                b.user_id,
                b.check_in,
                b.check_out,
                b.total_price,
                b.status,
                b.created_at
            FROM bookings b
            ORDER BY b.id
        """)

        old_bookings = mysql_cursor.fetchall()
        mysql_cursor.close()

        print(f"Found {len(old_bookings)} original bookings.")

        # Load the old-to-new user ID mappings.
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT legacy_user_id, id
                FROM public.profiles
                WHERE legacy_user_id IS NOT NULL
            """)
            user_mapping = {
                int(old_id): str(new_id)
                for old_id, new_id in cursor.fetchall()
            }

            cursor.execute("""
                SELECT id
                FROM public.rooms
            """)
            room_ids = {int(row[0]) for row in cursor.fetchall()}

            cursor.execute("""
                SELECT id
                FROM public.bookings
            """)
            existing_booking_ids = {
                int(row[0]) for row in cursor.fetchall()
            }

        print(f"Available user mappings: {len(user_mapping)}")
        print(f"Available rooms: {len(room_ids)}")

        # Validate every booking before inserting anything.
        for booking in old_bookings:
            booking_id = int(booking["id"])
            room_id = int(booking["room_id"])
            user_id = int(booking["user_id"])
            status = booking["status"]

            if user_id not in user_mapping:
                raise ValueError(
                    f"Booking {booking_id}: missing user mapping "
                    f"for old user ID {user_id}"
                )

            if room_id not in room_ids:
                raise ValueError(
                    f"Booking {booking_id}: room {room_id} "
                    "does not exist in Supabase"
                )

            if status not in VALID_STATUSES:
                raise ValueError(
                    f"Booking {booking_id}: invalid status {status}"
                )

            if booking["check_out"] <= booking["check_in"]:
                raise ValueError(
                    f"Booking {booking_id}: invalid booking dates"
                )

            if float(booking["total_price"]) <= 0:
                raise ValueError(
                    f"Booking {booking_id}: invalid historical total"
                )

            if booking_id in existing_booking_ids:
                raise ValueError(
                    f"Booking ID {booking_id} already exists in Supabase. "
                    "Stopping to avoid duplicates."
                )

        print("All booking records passed validation.")

        # Insert records without recalculating historical prices.
        with transaction.atomic():
            with connection.cursor() as cursor:
                for booking in old_bookings:
                    cursor.execute("""
                        INSERT INTO public.bookings (
                            id,
                            room_id,
                            guest_id,
                            check_in,
                            check_out,
                            total_price,
                            status,
                            created_at
                        )
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """, [
                        int(booking["id"]),
                        int(booking["room_id"]),
                        user_mapping[int(booking["user_id"])],
                        booking["check_in"],
                        booking["check_out"],
                        booking["total_price"],
                        booking["status"],
                        booking["created_at"],
                    ])

                    print(
                        f"Imported booking {booking['id']} "
                        f"for room ID {booking['room_id']}."
                    )

                # Reset the identity sequence after preserving old IDs.
                cursor.execute("""
                    SELECT setval(
                        pg_get_serial_sequence(
                            'public.bookings', 'id'
                        ),
                        COALESCE(
                            (SELECT MAX(id) FROM public.bookings),
                            1
                        ),
                        EXISTS (
                            SELECT 1 FROM public.bookings
                        )
                    )
                """)

        with connection.cursor() as cursor:
            cursor.execute("SELECT COUNT(*) FROM public.bookings")
            total = cursor.fetchone()[0]

            cursor.execute("""
                SELECT id, room_id, guest_id, check_in,
                       check_out, total_price, status
                FROM public.bookings
                ORDER BY id
            """)
            migrated = cursor.fetchall()

        print("\nBOOKING MIGRATION COMPLETED!")
        print(f"Original bookings: {len(old_bookings)}")
        print(f"Supabase bookings: {total}")
        print("\nMigrated booking records:")

        for row in migrated:
            print(row)

    except Exception as error:
        print("\nBOOKING MIGRATION FAILED.")
        print(f"Error: {error}")
        sys.exit(1)

    finally:
        if mysql_connection and mysql_connection.is_connected():
            mysql_connection.close()


if __name__ == "__main__":
    migrate_bookings()
