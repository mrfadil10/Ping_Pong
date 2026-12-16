"""Kept apart from the views: DRF imports this while it is still loading its settings."""
from rest_framework_simplejwt.authentication import JWTAuthentication

ACCESS_COOKIE = "access_token"


class CookieJWTAuthentication(JWTAuthentication):
    def authenticate(self, request):
        header = self.get_header(request)
        if header is not None:
            return super().authenticate(request)
        raw = request.COOKIES.get(ACCESS_COOKIE)
        if not raw:
            return None
        validated = self.get_validated_token(raw)
        return self.get_user(validated), validated
