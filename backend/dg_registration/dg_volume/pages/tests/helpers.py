from django.contrib.auth.models import User
from django.test import override_settings
from rest_framework_simplejwt.tokens import RefreshToken

PASSWORD = "Test-pass-12345!"

# Keep tests away from the dev Redis: local cache for rate limits, in-memory channel layer.
# The test client talks plain HTTP, so skip the HTTPS redirect.
isolated = override_settings(
    SECURE_SSL_REDIRECT=False,
    CACHES={"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}},
    CHANNEL_LAYERS={"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}},
)


def make_user(username):
    """A user (the post_save signal also creates its UserProfile)."""
    return User.objects.create_user(username, f"{username}@example.test", PASSWORD)


def access_cookie(user):
    return f"access_token={RefreshToken.for_user(user).access_token}"
