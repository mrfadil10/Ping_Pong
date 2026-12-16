from unittest import mock

from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import TestCase, override_settings

from pages import google_auth
from .helpers import isolated, make_user

CLIENT_ID = "test-client.apps.googleusercontent.com"


def claims(**overrides):
    data = {
        "aud": CLIENT_ID, "iss": "https://accounts.google.com", "email": "jo@example.test",
        "email_verified": "true", "given_name": "Jo", "name": "Jo Smith", "sub": "123",
    }
    data.update(overrides)
    return data


def google_says(data, status=200):
    response = mock.Mock(status_code=status)
    response.json.return_value = data
    return mock.patch.object(google_auth.requests, "get", return_value=response)


@isolated
@mock.patch.dict("os.environ", {"VITE_GOOGLE_CLIENT_ID": CLIENT_ID})
class GoogleSignInTests(TestCase):
    def setUp(self):
        cache.clear()

    def sign_in(self, token="t"):
        return self.client.post("/api/auth/google/", {"id_token": token}, content_type="application/json")

    def test_new_user_is_created_and_signed_in_with_cookies(self):
        with google_says(claims(email="Jo.Smith@Example.test", given_name="José")):
            res = self.sign_in()
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.cookies["access_token"]["httponly"])
        self.assertNotIn("access", res.json())
        user = User.objects.get(email="jo.smith@example.test")
        self.assertEqual(user.username, "jose")
        self.assertFalse(user.has_usable_password())
        self.assertEqual(self.client.get("/api/user/profile/").json()["username"], "jose")

    def test_existing_account_with_that_email_is_used(self):
        existing = make_user("alice")
        existing.email = "jo@example.test"
        existing.save()
        with google_says(claims(email="JO@example.test")):
            self.assertEqual(self.sign_in().status_code, 200)
        self.assertEqual(User.objects.filter(email__iexact="jo@example.test").count(), 1)
        self.assertEqual(self.client.get("/api/user/profile/").json()["username"], "alice")

    def test_token_for_another_app_is_rejected(self):
        with google_says(claims(aud="someone-else.apps.googleusercontent.com")):
            self.assertEqual(self.sign_in().status_code, 400)
        self.assertFalse(User.objects.filter(email="jo@example.test").exists())

    def test_wrong_issuer_or_unverified_email_is_rejected(self):
        with google_says(claims(iss="https://evil.example")):
            self.assertEqual(self.sign_in().status_code, 400)
        with google_says(claims(email_verified="false")):
            self.assertEqual(self.sign_in().status_code, 400)
        self.assertEqual(User.objects.count(), 0)

    def test_invalid_or_missing_token(self):
        with google_says({"error": "invalid_token"}, status=400):
            self.assertEqual(self.sign_in().status_code, 400)
        self.assertEqual(self.client.post("/api/auth/google/", {}, content_type="application/json").status_code, 400)

    def test_names_are_unique_and_safe(self):
        make_user("sam")
        for email in ("a@example.test", "b@example.test"):
            self.client.cookies.clear()
            with google_says(claims(given_name="Sam", name="Sam Lee", email=email)):
                self.sign_in()
        self.assertEqual(User.objects.get(email="a@example.test").username, "sam-2")
        self.assertEqual(User.objects.get(email="b@example.test").username, "sam-3")
        # Too-short first name: use the full name instead.
        self.client.cookies.clear()
        with google_says(claims(given_name="Jo", name="Jo Smith", email="jo@example.test")):
            self.sign_in()
        self.assertEqual(User.objects.get(email="jo@example.test").username, "josmith")
        # No usable letters in the name: use the email's local part, without dots or underscores.
        self.client.cookies.clear()
        with google_says(claims(given_name="李", name="李 小龙", email="x.y_z@example.test")):
            self.sign_in()
        self.assertEqual(User.objects.get(email="x.y_z@example.test").username, "xyz")

    def test_disabled_account_cannot_sign_in(self):
        user = make_user("bob")
        user.email, user.is_active = "jo@example.test", False
        user.save()
        with google_says(claims()):
            self.assertEqual(self.sign_in().status_code, 403)

    def test_rate_limited(self):
        with google_says({"error": "invalid_token"}, status=400):
            codes = [self.sign_in().status_code for _ in range(11)]
        self.assertEqual(codes[-1], 429)

    def test_42_sign_in_is_gone(self):
        self.assertEqual(self.client.post("/api/auth/intra/", {"code": "x"}, content_type="application/json").status_code, 404)
