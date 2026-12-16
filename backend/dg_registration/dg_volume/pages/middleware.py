from http.cookies import SimpleCookie, CookieError

from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken


@database_sync_to_async
def get_user_from_token(token_str):
    """Validate a JWT access token and return the corresponding user or AnonymousUser."""
    try:
        access_token = AccessToken(token_str)
        user_id = access_token.get("user_id")
        if not user_id:
            return AnonymousUser()
        User = get_user_model()
        return User.objects.get(id=user_id)
    except (TokenError, get_user_model().DoesNotExist, Exception):
        return AnonymousUser()


class JWTAuthMiddleware:
    """Authenticates WebSocket connections from the access_token cookie (or a Bearer header).

    Tokens are no longer accepted in the URL: URLs end up in proxy and server logs.
    """

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        token = None
        headers = dict(scope.get("headers", []))
        cookies = SimpleCookie()
        try:
            cookies.load(headers.get(b"cookie", b"").decode("latin-1"))
        except CookieError:
            pass
        if "access_token" in cookies:
            token = cookies["access_token"].value
        else:
            auth_header = headers.get(b"authorization", b"").decode("utf-8")
            if auth_header.startswith("Bearer "):
                token = auth_header.split(" ", 1)[1].strip()

        if token:
            scope["user"] = await get_user_from_token(token)

        return await self.app(scope, receive, send)
