"""JWTs live in httpOnly cookies, so page scripts (and any injected script) cannot read them.

- Login views call `login_response(user)`, which sets both cookies.
- `CookieJWTAuthentication` (pages/authentication.py) reads the access token from the cookie.
- `CookieTokenRefreshView` swaps the refresh cookie for new tokens (they rotate).
- `clear_auth_cookies` is used on logout.

Cookies are Secure and SameSite=Strict: the browser never sends them on cross-site
requests, which is what protects these cookie-authenticated endpoints from CSRF.
"""
from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from .authentication import ACCESS_COOKIE, CookieJWTAuthentication  # noqa: F401
REFRESH_COOKIE = "refresh_token"
COOKIE_PATH = "/api/"


def _lifetime(name):
    return int(settings.SIMPLE_JWT[name].total_seconds())


def set_auth_cookies(response, access, refresh=None):
    options = dict(httponly=True, secure=True, samesite="Strict", path=COOKIE_PATH)
    response.set_cookie(ACCESS_COOKIE, access, max_age=_lifetime("ACCESS_TOKEN_LIFETIME"), **options)
    if refresh:
        response.set_cookie(REFRESH_COOKIE, refresh, max_age=_lifetime("REFRESH_TOKEN_LIFETIME"), **options)
    return response


def clear_auth_cookies(response):
    for name in (ACCESS_COOKIE, REFRESH_COOKIE):
        response.delete_cookie(name, path=COOKIE_PATH, samesite="Strict")
    return response


def login_response(user, data=None, status_code=status.HTTP_200_OK):
    """A response that signs `user` in. The tokens go only into cookies, never the body."""
    refresh = RefreshToken.for_user(user)
    response = Response({"detail": "Signed in", **(data or {})}, status=status_code)
    return set_auth_cookies(response, str(refresh.access_token), str(refresh))


class CookieTokenRefreshView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        raw = request.COOKIES.get(REFRESH_COOKIE)
        if not raw:
            return Response({"detail": "Not signed in"}, status=status.HTTP_401_UNAUTHORIZED)
        serializer = TokenRefreshSerializer(data={"refresh": raw})
        try:
            serializer.is_valid(raise_exception=True)
        except (TokenError, InvalidToken):
            return clear_auth_cookies(Response({"detail": "Session expired"}, status=status.HTTP_401_UNAUTHORIZED))
        tokens = serializer.validated_data
        return set_auth_cookies(Response({"detail": "Refreshed"}), tokens["access"], tokens.get("refresh"))
