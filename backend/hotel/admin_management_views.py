
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from accounts.models import Profile
from accounts.authentication import get_supabase_client
from hotel.models import Booking, Review
from accounts.permissions import IsAdmin


class AdminManagementBaseView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @staticmethod
    def profile_data(profile):
        return {
            "id": str(profile.id),
            "full_name": profile.full_name,
            "email": profile.email,
            "phone": profile.phone or "",
            "role": profile.role,
        }

    @staticmethod
    def get_profile(profile_id, role=None):
        try:
            profile = Profile.objects.get(id=profile_id)
        except (Profile.DoesNotExist, ValidationError, ValueError):
            return None

        if role and profile.role != role:
            return None

        return profile

    @staticmethod
    def validate_text(value, field, required=False, maximum=150):
        if value is None:
            value = ""

        value = str(value).strip()

        if required and not value:
            raise ValueError(f"{field} is required.")

        if len(value) > maximum:
            raise ValueError(
                f"{field} cannot exceed {maximum} characters."
            )

        return value


class AdminStaffManagementView(AdminManagementBaseView):
    """
    GET: List receptionists.
    POST: Create a receptionist using Supabase Auth.
    The Supabase trigger creates the profile automatically.
    """

    def get(self, request):
        staff = Profile.objects.filter(
            role="RECEPTIONIST"
        ).order_by("full_name")

        return Response({
            "success": True,
            "staff": [
                self.profile_data(person)
                for person in staff
            ],
        })

    def post(self, request):
        full_name = self.validate_text(
            request.data.get("full_name"),
            "Full name",
            required=True,
            maximum=150,
        )

        email = self.validate_text(
            request.data.get("email"),
            "Email",
            required=True,
            maximum=255,
        ).lower()

        phone = self.validate_text(
            request.data.get("phone"),
            "Phone",
            maximum=30,
        )

        password = request.data.get("password", "")

        if not isinstance(password, str) or len(password) < 8:
            return Response({
                "success": False,
                "message": "Password must contain at least 8 characters.",
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            validate_email(email)
        except ValidationError:
            return Response({
                "success": False,
                "message": "Please enter a valid email address.",
            }, status=status.HTTP_400_BAD_REQUEST)

        if Profile.objects.filter(email__iexact=email).exists():
            return Response({
                "success": False,
                "message": "An account with this email already exists.",
            }, status=status.HTTP_400_BAD_REQUEST)

        client = get_supabase_client()
        supabase_user_id = None

        try:
            result = client.auth.admin.create_user({
                "email": email,
                "password": password,
                "email_confirm": True,
                "user_metadata": {
                    "full_name": full_name,
                },
            })

            auth_user = getattr(result, "user", None)

            if not auth_user or not auth_user.id:
                return Response({
                    "success": False,
                    "message": "Supabase did not return a valid user.",
                }, status=status.HTTP_400_BAD_REQUEST)

            supabase_user_id = str(auth_user.id)

            # The database trigger has already created this profile.
            profile = Profile.objects.get(id=supabase_user_id)

            # Assign the privileged role only from this admin-only API.
            profile.full_name = full_name
            profile.email = email
            profile.phone = phone or None
            profile.role = "RECEPTIONIST"

            profile.save(update_fields=[
                "full_name",
                "email",
                "phone",
                "role",
            ])

            return Response({
                "success": True,
                "message": "Receptionist account created successfully.",
                "staff": self.profile_data(profile),
            }, status=status.HTTP_201_CREATED)

        except Profile.DoesNotExist:
            # The Auth user was created but the trigger did not
            # produce its corresponding profile.
            if supabase_user_id:
                try:
                    client.auth.admin.delete_user(supabase_user_id)
                except Exception:
                    pass

            return Response({
                "success": False,
                "message": (
                    "The authentication account was created, "
                    "but its profile was not found. Check the "
                    "Supabase profile trigger."
                ),
            }, status=status.HTTP_400_BAD_REQUEST)

        except IntegrityError:
            if supabase_user_id:
                try:
                    client.auth.admin.delete_user(supabase_user_id)
                except Exception:
                    pass

            return Response({
                "success": False,
                "message": (
                    "The profile could not be saved because of a "
                    "database conflict. Check whether this email "
                    "or account already exists."
                ),
            }, status=status.HTTP_400_BAD_REQUEST)

        except Exception:
            if supabase_user_id:
                try:
                    client.auth.admin.delete_user(supabase_user_id)
                except Exception:
                    pass

            return Response({
                "success": False,
                "message": (
                    "Could not create the receptionist account. "
                    "Check Supabase Auth and the profile trigger."
                ),
            }, status=status.HTTP_400_BAD_REQUEST)


class AdminStaffDetailView(AdminManagementBaseView):
    """
    PATCH: Edit a receptionist.
    DELETE: Remove a receptionist without damaging guest records.
    """

    def patch(self, request, staff_id):
        profile = self.get_profile(
            staff_id,
            role="RECEPTIONIST",
        )

        if not profile:
            return Response({
                "success": False,
                "message": "Receptionist account not found.",
            }, status=status.HTTP_404_NOT_FOUND)

        try:
            full_name = self.validate_text(
                request.data.get("full_name", profile.full_name),
                "Full name",
                required=True,
                maximum=150,
            )

            email = self.validate_text(
                request.data.get("email", profile.email),
                "Email",
                required=True,
                maximum=255,
            ).lower()

            phone = self.validate_text(
                request.data.get("phone", profile.phone or ""),
                "Phone",
                maximum=30,
            )

            validate_email(email)

            if Profile.objects.filter(
                email__iexact=email
            ).exclude(id=profile.id).exists():
                return Response({
                    "success": False,
                    "message": "Another account already uses this email.",
                }, status=status.HTTP_400_BAD_REQUEST)

            password = request.data.get("password", "")

            if password and (
                not isinstance(password, str) or len(password) < 8
            ):
                return Response({
                    "success": False,
                    "message": (
                        "A new password must contain at least "
                        "8 characters."
                    ),
                }, status=status.HTTP_400_BAD_REQUEST)

        except (ValueError, ValidationError, AttributeError) as error:
            return Response({
                "success": False,
                "message": str(error),
            }, status=status.HTTP_400_BAD_REQUEST)

        old_values = {
            "full_name": profile.full_name,
            "email": profile.email,
            "phone": profile.phone,
        }

        attributes = {
            "email": email,
            "user_metadata": {
                "full_name": full_name,
            },
        }

        if password:
            attributes["password"] = password

        try:
            client = get_supabase_client()

            client.auth.admin.update_user_by_id(
                str(profile.id),
                attributes,
            )

            try:
                profile.full_name = full_name
                profile.email = email
                profile.phone = phone or None

                profile.save(update_fields=[
                    "full_name",
                    "email",
                    "phone",
                ])

            except Exception:
                # Restore the Auth email and metadata if profile
                # updating fails.
                try:
                    client.auth.admin.update_user_by_id(
                        str(profile.id),
                        {
                            "email": old_values["email"],
                            "user_metadata": {
                                "full_name": old_values["full_name"],
                            },
                        },
                    )
                except Exception:
                    pass

                raise

            return Response({
                "success": True,
                "message": "Receptionist updated successfully.",
                "staff": self.profile_data(profile),
            })

        except Exception:
            return Response({
                "success": False,
                "message": (
                    "Could not update the receptionist. "
                    "Check the email and Supabase Auth configuration."
                ),
            }, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, staff_id):
        profile = self.get_profile(
            staff_id,
            role="RECEPTIONIST",
        )

        if not profile:
            return Response({
                "success": False,
                "message": "Receptionist account not found.",
            }, status=status.HTTP_404_NOT_FOUND)

        # Protect actual guest booking and review records.
        booking_exists = Booking.objects.filter(
            guest_id=profile.id
        ).exists()

        review_exists = Review.objects.filter(
            guest_id=profile.id
        ).exists()

        if booking_exists or review_exists:
            return Response({
                "success": False,
                "message": (
                    "This account is also linked to guest booking "
                    "or review records. It cannot be permanently "
                    "removed without protecting those records."
                ),
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            client = get_supabase_client()

            # Delete the Auth user first.
            client.auth.admin.delete_user(str(profile.id))

            # There is no FK from profiles to auth.users,
            # so remove the profile explicitly.
            profile.delete()

            return Response({
                "success": True,
                "message": "Receptionist account removed successfully.",
            })

        except Exception:
            return Response({
                "success": False,
                "message": (
                    "Could not completely remove this receptionist. "
                    "Please check Supabase Auth and the profile record."
                ),
            }, status=status.HTTP_400_BAD_REQUEST)


class AdminGuestDetailView(AdminManagementBaseView):
    """
    PATCH: Edit a guest's profile details without changing
    their role, login credentials or booking history.
    """

    def patch(self, request, guest_id):
        profile = self.get_profile(
            guest_id,
            role="GUEST",
        )

        if not profile:
            return Response({
                "success": False,
                "message": "Guest account not found.",
            }, status=status.HTTP_404_NOT_FOUND)

        try:
            full_name = self.validate_text(
                request.data.get("full_name", profile.full_name),
                "Full name",
                required=True,
                maximum=150,
            )

            phone = self.validate_text(
                request.data.get("phone", profile.phone or ""),
                "Phone",
                maximum=30,
            )

            profile.full_name = full_name
            profile.phone = phone or None

            profile.save(update_fields=[
                "full_name",
                "phone",
            ])

            return Response({
                "success": True,
                "message": "Guest profile updated successfully.",
                "guest": self.profile_data(profile),
            })

        except (ValueError, AttributeError) as error:
            return Response({
                "success": False,
                "message": str(error),
            }, status=status.HTTP_400_BAD_REQUEST)

        except Exception:
            return Response({
                "success": False,
                "message": "Could not update this guest profile.",
            }, status=status.HTTP_400_BAD_REQUEST)
