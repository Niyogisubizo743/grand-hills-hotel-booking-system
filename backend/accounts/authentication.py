
from functools import lru_cache

from django.conf import settings
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

from supabase import create_client

from accounts.models import Profile


@lru_cache(maxsize=1)
def get_supabase_client():
    supabase_url = settings.SUPABASE_URL
    supabase_key = settings.SUPABASE_SECRET_KEY

    if not supabase_url or not supabase_key:
        raise RuntimeError("Supabase authentication configuration is missing.")

    return create_client(supabase_url, supabase_key)


class SupabaseAuthenticatedUser:

    def __init__(self, profile):
        self.profile = profile

    @property
    def is_authenticated(self):
        return True

    @property
    def is_anonymous(self):
        return False

    def __getattr__(self, name):
        return getattr(self.profile, name)


class SupabaseAuthentication(BaseAuthentication):

    def authenticate(self, request):
        authorization = request.headers.get("Authorization")

        if not authorization:
            return None

        parts = authorization.split()

        if len(parts) != 2 or parts[0].lower() != "bearer":
            raise AuthenticationFailed(
                "Authorization header must use Bearer token."
            )

        token = parts[1]

        try:
            response = get_supabase_client().auth.get_user(token)

            if not response or not response.user:
                raise AuthenticationFailed("Invalid access token.")

            profile = Profile.objects.get(id=response.user.id)

            return SupabaseAuthenticatedUser(profile), token

        except Profile.DoesNotExist:
            raise AuthenticationFailed(
                "Your account profile was not found."
            )

        except AuthenticationFailed:
            raise

        except Exception:
            raise AuthenticationFailed(
                "Invalid or expired Supabase access token."
            )

    def authenticate_header(self, request):
        return "Bearer"
