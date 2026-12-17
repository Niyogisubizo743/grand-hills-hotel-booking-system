
from django.utils import timezone
from django.core.exceptions import ValidationError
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
            return None

        value = str(value).strip()

        if required and not value:
            raise ValueError(f"{field} is required.")

        if len(value) > maximum:
            raise ValueError(f"{field} cannot exceed {maximum} characters.")

        return value


class AdminStaffManagementView(AdminManagementBaseView):
    """
    GET: List receptionists.
    POST: Create a receptionist in Supabase Auth and profiles.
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
        full_name = request.data.get("full_name", "").strip()
        email = request.data.get("email", "").strip().lower()
        phone = request.data.get("phone", "").strip()
        password = request.data.get("password", "")

        if not full_name or not email or not password:
            return Response(
                {
                    "success": False,
                    "message": "Full name, email and password are required.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(full_name) > 150 or len(phone) > 30:
            return Response(
                {
                    "success": False,
                    "message": "Name or phone number is too long.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(password) < 8:
            return Response(
                {
                    "success": False,
                    "message": "Password must contain at least 8 characters.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if Profile.objects.filter(email__iexact=email).exists():
            return Response(
                {
                    "success": False,
                    "message": "An account with this email already exists.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        supabase_user_id = None

        try:
            client = get_supabase_client()

            result = client.auth.admin.create_user({
                "email": email,
                "password": password,
                "email_confirm": True,
                "user_metadata": {
                    "full_name": full_name,
                    "role": "RECEPTIONIST",
                },
            })

            auth_user = getattr(result, "user", None)

            if not auth_user or not auth_user.id:
                return Response(
                    {
                        "success": False,
                        "message": "Supabase did not return a valid user.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            supabase_user_id = auth_user.id

            with transaction.atomic():
                profile = Profile.objects.create(
                    id=supabase_user_id,
                    full_name=full_name,
                    email=email,
                    phone=phone or None,
                    role="RECEPTIONIST",
                    created_at=timezone.now(),
                )

            return Response(
                {
                    "success": True,
                    "message": "Receptionist account created successfully.",
                    "staff": self.profile_data(profile),
                },
                status=status.HTTP_201_CREATED,
            )

        except IntegrityError:
            if supabase_user_id:
                try:
                    get_supabase_client().auth.admin.delete_user(
                        str(supabase_user_id)
                    )
                except Exception:
                    pass

            return Response(
                {
                    "success": False,
                    "message": "The account could not be saved. Check whether this email or user already exists.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        except Exception:
            if supabase_user_id:
                try:
                    get_supabase_client().auth.admin.delete_user(
                        str(supabase_user_id)
                    )
                except Exception:
                    pass

            return Response(
                {
                    "success": False,
                    "message": "Could not create the receptionist account. Check the Supabase configuration and try again.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )


class AdminStaffDetailView(AdminManagementBaseView):
    """
    PATCH: Edit a receptionist.
    DELETE: Remove a receptionist if no booking or review records depend on it.
    """

    def patch(self, request, staff_id):
        profile = self.get_profile(staff_id, role="RECEPTIONIST")

        if not profile:
            return Response(
                {
                    "success": False,
                    "message": "Receptionist account not found.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        full_name = request.data.get("full_name", profile.full_name)
        email = request.data.get("email", profile.email)
        phone = request.data.get("phone", profile.phone or "")
        password = request.data.get("password", "")

        try:
            full_name = self.validate_text(
                full_name, "Full name", required=True, maximum=150
            )
            email = self.validate_text(
                email, "Email", required=True, maximum=255
            ).lower()
            phone = self.validate_text(
                phone, "Phone", maximum=30
            )

            if Profile.objects.filter(
                email__iexact=email
            ).exclude(id=profile.id).exists():
                return Response(
                    {
                        "success": False,
                        "message": "Another account already uses this email.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if password and len(password) < 8:
                return Response(
                    {
                        "success": False,
                        "message": "A new password must contain at least 8 characters.",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        except (ValueError, AttributeError) as error:
            return Response(
                {
                    "success": False,
                    "message": str(error),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        old_values = {
            "full_name": profile.full_name,
            "email": profile.email,
            "phone": profile.phone,
        }

        attributes = {
            "email": email,
            "user_metadata": {
                "full_name": full_name,
                "role": "RECEPTIONIST",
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
                profile.save(
                    update_fields=["full_name", "email", "phone"]
                )

            except Exception:
                rollback_attributes = {
                    "email": old_values["email"],
                    "user_metadata": {
                        "full_name": old_values["full_name"],
                        "role": "RECEPTIONIST",
                    },
                }

                try:
                    client.auth.admin.update_user_by_id(
                        str(profile.id),
                        rollback_attributes,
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
            return Response(
                {
                    "success": False,
                    "message": "Could not update the receptionist. Check the email and Supabase Auth configuration.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

    def delete(self, request, staff_id):
        profile = self.get_profile(staff_id, role="RECEPTIONIST")

        if not profile:
            return Response(
                {
                    "success": False,
                    "message": "Receptionist account not found.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # Never remove an account that is referenced by hotel records.
        if Booking.objects.filter(guest_id=profile.id).exists():
            return Response(
                {
                    "success": False,
                    "message": "This account is linked to booking records and cannot be removed.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if Review.objects.filter(guest_id=profile.id).exists():
            return Response(
                {
                    "success": False,
                    "message": "This account is linked to review records and cannot be removed.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            get_supabase_client().auth.admin.delete_user(
                str(profile.id)
            )

            return Response({
                "success": True,
                "message": "Receptionist account removal was requested successfully.",
            })

        except Exception:
            return Response(
                {
                    "success": False,
                    "message": "Could not remove this account. Check its Supabase Auth and database relationships.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )


class AdminGuestDetailView(AdminManagementBaseView):
    """
    PATCH: Edit a guest's profile details without changing their role,
    login credentials or booking history.
    """

    def patch(self, request, guest_id):
        profile = self.get_profile(guest_id, role="GUEST")

        if not profile:
            return Response(
                {
                    "success": False,
                    "message": "Guest account not found.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        full_name = request.data.get("full_name", profile.full_name)
        phone = request.data.get("phone", profile.phone or "")

        try:
            full_name = self.validate_text(
                full_name, "Full name", required=True, maximum=150
            )
            phone = self.validate_text(
                phone, "Phone", maximum=30
            )

            profile.full_name = full_name
            profile.phone = phone or None
            profile.save(update_fields=["full_name", "phone"])

            return Response({
                "success": True,
                "message": "Guest profile updated successfully.",
                "guest": self.profile_data(profile),
            })

        except (ValueError, AttributeError) as error:
            return Response(
                {
                    "success": False,
                    "message": str(error),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        except Exception:
            return Response(
                {
                    "success": False,
                    "message": "Could not update this guest profile.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
