"""Sign in with Google: verify the ID token from the Google button, then find or create the user."""
import os
import re
import unicodedata

import requests
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.db import IntegrityError, transaction

from .models import UserProfile

TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"
GOOGLE_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}
MAX_PICTURE_BYTES = 2 * 1024 * 1024
USERNAME_MAX = 15


class GoogleAuthError(Exception):
    """The token is missing, invalid, or not meant for this app."""


def google_client_id():
    return os.getenv("VITE_GOOGLE_CLIENT_ID", "")


def verify_id_token(id_token):
    """Return the token's claims if Google issued it for this app to a verified email."""
    client_id = google_client_id()
    if not client_id:
        raise GoogleAuthError("Google sign-in is not configured.")
    if not id_token or not isinstance(id_token, str):
        raise GoogleAuthError("Missing Google token.")
    try:
        # Google checks the signature and expiry; we check who it was issued for.
        res = requests.get(TOKENINFO_URL, params={"id_token": id_token}, timeout=5)
    except requests.RequestException:
        raise GoogleAuthError("Couldn't reach Google. Try again.")
    if res.status_code != 200:
        raise GoogleAuthError("Invalid Google token.")
    claims = res.json()
    if claims.get("aud") != client_id:
        # A token issued to another site must not sign anyone in here.
        raise GoogleAuthError("Invalid Google token.")
    if claims.get("iss") not in GOOGLE_ISSUERS:
        raise GoogleAuthError("Invalid Google token.")
    if str(claims.get("email_verified")).lower() != "true" or not claims.get("email"):
        raise GoogleAuthError("Your Google email address isn't verified.")
    return claims


def _base_username(claims):
    """'José Ramírez' / jose.ramirez@... -> 'joseramirez' (letters and digits only)."""
    for source in (claims.get("given_name"), claims.get("name"), claims["email"].split("@")[0]):
        text = unicodedata.normalize("NFKD", source or "").encode("ascii", "ignore").decode()
        text = re.sub(r"[^a-z0-9]", "", text.lower())
        if len(text) >= 3:
            return text[:USERNAME_MAX]
    return "player"


def unique_username(base):
    User = get_user_model()
    taken = set(User.objects.filter(username__istartswith=base).values_list("username", flat=True))
    taken = {name.lower() for name in taken}
    if base not in taken:
        return base
    n = 2
    while True:
        suffix = f"-{n}"
        candidate = base[:USERNAME_MAX - len(suffix)] + suffix
        if candidate not in taken:
            return candidate
        n += 1


def _save_picture(user, url):
    """Use the Google picture as avatar for a new account. Failure just keeps the default."""
    if not url or not url.startswith("https://"):
        return
    try:
        res = requests.get(url, timeout=5, stream=True)
        kind = res.headers.get("Content-Type", "")
        if res.status_code != 200 or kind not in ("image/jpeg", "image/png", "image/webp"):
            return
        data = res.raw.read(MAX_PICTURE_BYTES + 1, decode_content=True)
        if len(data) > MAX_PICTURE_BYTES:
            return
        ext = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}[kind]
        profile = UserProfile.objects.get(user=user)
        profile.profile_image.save(f"google_{user.id}.{ext}", ContentFile(data), save=True)
    except Exception:
        pass


def user_for_google(claims):
    """The account with this (verified) email, or a new one. Returns (user, created)."""
    User = get_user_model()
    email = claims["email"].strip().lower()
    user = User.objects.filter(email__iexact=email).order_by("id").first()
    if user:
        return user, False
    base = _base_username(claims)
    for _ in range(5):   # another sign-up could take the name at the same moment
        try:
            with transaction.atomic():
                user = User(username=unique_username(base), email=email)
                user.set_unusable_password()
                user.save()
            break
        except IntegrityError:
            continue
    else:
        raise GoogleAuthError("Couldn't create your account. Try again.")
    _save_picture(user, claims.get("picture"))
    return user, True
