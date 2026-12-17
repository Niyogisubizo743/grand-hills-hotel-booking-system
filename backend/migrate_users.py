
import os
import sys
import secrets
from pathlib import Path

import django
import mysql.connector
from dotenv import load_dotenv
from supabase import create_client

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.db import connection, transaction

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY")


def migrate_users():
    mysql_connection = None

    try:
        if not SUPABASE_URL or not SUPABASE_SECRET_KEY:
            raise ValueError("Supabase credentials are missing from .env")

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
            SELECT id, name, email, phone, role, created_at
            FROM users
            ORDER BY id
        """)

        old_users = mysql_cursor.fetchall()
        mysql_cursor.close()

        print(f"Found {len(old_users)} original accounts.")

        supabase = create_client(
            SUPABASE_URL,
            SUPABASE_SECRET_KEY
        )

        migrated = 0

        for old_user in old_users:
            email = old_user["email"].strip().lower()

            print(f"\nProcessing user: {email}")

            # Check whether this Auth account already exists.
            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT id FROM auth.users WHERE lower(email) = %s",
                    [email]
                )
                existing = cursor.fetchone()

            if existing:
                auth_user_id = existing[0]
                print("Auth account already exists. Reusing it.")

            else:
                temporary_password = secrets.token_urlsafe(48)

                response = supabase.auth.admin.create_user({
                    "email": email,
                    "password": temporary_password,
                    "email_confirm": True,
                    "user_metadata": {
                        "full_name": old_user["name"],
                        "legacy_user_id": old_user["id"],
                    },
                })

                if not response.user:
                    raise RuntimeError(
                        f"Supabase did not return a user for {email}"
                    )

                auth_user_id = str(response.user.id)
                print("Supabase Auth account created.")

                # The database trigger should create the profile.
                # Verify that it exists before updating it.
                with connection.cursor() as cursor:
                    cursor.execute(
                        "SELECT id FROM public.profiles WHERE id = %s",
                        [auth_user_id]
                    )
                    profile_exists = cursor.fetchone()

                if not profile_exists:
                    raise RuntimeError(
                        f"Profile trigger did not create a profile for {email}"
                    )

            # Preserve the original account information.
            with transaction.atomic():
                with connection.cursor() as cursor:
                    cursor.execute("""
                        UPDATE public.profiles
                        SET
                            legacy_user_id = %s,
                            full_name = %s,
                            email = %s,
                            phone = %s,
                            role = %s,
                            created_at = %s
                        WHERE id = %s
                    """, [
                        old_user["id"],
                        old_user["name"],
                        email,
                        old_user["phone"] or None,
                        old_user["role"],
                        old_user["created_at"],
                        auth_user_id,
                    ])

                    if cursor.rowcount != 1:
                        raise RuntimeError(
                            f"Could not update profile for {email}"
                        )

            migrated += 1
            print(
                f"Profile migrated: {old_user['name']} "
                f"({old_user['role']})"
            )

        # Verify the final account and profile totals.
        with connection.cursor() as cursor:
            cursor.execute("SELECT COUNT(*) FROM auth.users")
            auth_count = cursor.fetchone()[0]

            cursor.execute("SELECT COUNT(*) FROM public.profiles")
            profile_count = cursor.fetchone()[0]

            cursor.execute("""
                SELECT role, COUNT(*)
                FROM public.profiles
                WHERE legacy_user_id IS NOT NULL
                GROUP BY role
                ORDER BY role
            """)
            role_counts = cursor.fetchall()

        print("\nACCOUNT MIGRATION COMPLETED!")
        print(f"Original accounts processed: {migrated}")
        print(f"Supabase Auth users: {auth_count}")
        print(f"Supabase profiles: {profile_count}")
        print("\nMigrated roles:")

        for role, count in role_counts:
            print(f"{role}: {count}")

        print(
            "\nIMPORTANT: Account holders must use "
            "Forgot Password to set their own passwords."
        )

    except Exception as error:
        print("\nACCOUNT MIGRATION FAILED.")
        print(f"Error: {error}")
        sys.exit(1)

    finally:
        if mysql_connection and mysql_connection.is_connected():
            mysql_connection.close()


if __name__ == "__main__":
    migrate_users()
