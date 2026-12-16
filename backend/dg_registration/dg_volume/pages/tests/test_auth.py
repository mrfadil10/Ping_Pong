import re

from django.core import mail
from django.core.cache import cache
from django.test import TestCase

from pages.models import VerificationCode
from .helpers import PASSWORD, isolated, make_user


@isolated
class TwoStepLoginTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = make_user("alice")

    def password_step(self, password=PASSWORD, username="alice"):
        return self.client.post("/api/token/", {"username": username, "password": password}, content_type="application/json")

    def last_code(self):
        return re.search(r"code is: (\w+)", mail.outbox[-1].body).group(1)

    def verify(self, code, username="alice"):
        return self.client.post("/api/verify_code/", {"username": username, "code": code}, content_type="application/json")

    def test_password_alone_issues_no_tokens(self):
        res = self.password_step()
        self.assertEqual(res.status_code, 200)
        self.assertNotIn("access", res.json())
        self.assertNotIn("access_token", res.cookies)
        self.assertEqual(len(mail.outbox), 1)

    def test_wrong_password_rejected(self):
        self.assertEqual(self.password_step("nope").status_code, 401)
        self.assertEqual(len(mail.outbox), 0)

    def test_code_sets_httponly_cookies_and_no_tokens_in_body(self):
        self.password_step()
        res = self.verify(self.last_code())
        self.assertEqual(res.status_code, 200)
        self.assertNotIn("access", res.json())
        for name in ("access_token", "refresh_token"):
            cookie = res.cookies[name]
            self.assertTrue(cookie["httponly"])
            self.assertTrue(cookie["secure"])
            self.assertEqual(cookie["samesite"], "Strict")
        self.assertEqual(self.client.get("/api/user/profile/").status_code, 200)

    def test_code_works_only_once(self):
        self.password_step()
        code = self.last_code()
        self.assertEqual(self.verify(code).status_code, 200)
        self.assertEqual(self.verify(code).status_code, 400)

    def test_code_locked_after_five_wrong_tries(self):
        self.password_step()
        code = self.last_code()
        for _ in range(5):
            self.verify("ZZZZZZ")
        self.assertEqual(self.verify(code).status_code, 400)

    def test_new_login_retires_old_code(self):
        self.password_step()
        old = self.last_code()
        self.password_step()
        self.assertEqual(self.verify(old).status_code, 400)
        self.assertEqual(self.verify(self.last_code()).status_code, 200)

    def test_send_code_endpoint_is_gone(self):
        res = self.client.post("/api/send_code/", {"username": "alice"}, content_type="application/json")
        self.assertEqual(res.status_code, 404)

    def test_password_attempts_are_rate_limited_per_account(self):
        statuses = [self.password_step("wrong").status_code for _ in range(6)]
        self.assertEqual(statuses[:5], [401] * 5)
        self.assertEqual(statuses[5], 429)
        self.assertEqual(self.password_step().status_code, 429)  # even with the right password

    def test_spoofed_forwarded_for_does_not_reset_the_ip_limit(self):
        # nginx appends the real client address after whatever the client sent.
        real = "203.0.113.7"
        for i in range(10):
            self.client.post("/api/token/", {"username": f"u{i}", "password": "x"}, content_type="application/json",
                             HTTP_X_FORWARDED_FOR=f"10.0.0.{i}, {real}")
        res = self.client.post("/api/token/", {"username": "u99", "password": "x"}, content_type="application/json",
                               HTTP_X_FORWARDED_FOR=f"10.0.0.99, {real}")
        self.assertEqual(res.status_code, 429)


@isolated
class SessionTests(TestCase):
    def setUp(self):
        cache.clear()
        make_user("bob")
        self.client.post("/api/token/", {"username": "bob", "password": PASSWORD}, content_type="application/json")
        code = re.search(r"code is: (\w+)", mail.outbox[-1].body).group(1)
        self.client.post("/api/verify_code/", {"username": "bob", "code": code}, content_type="application/json")

    def test_refresh_rotates_and_old_refresh_is_blacklisted(self):
        old = self.client.cookies["refresh_token"].value
        res = self.client.post("/api/token/refresh/")
        self.assertEqual(res.status_code, 200)
        new = self.client.cookies["refresh_token"].value
        self.assertNotEqual(old, new)
        self.client.cookies["refresh_token"] = old
        self.assertEqual(self.client.post("/api/token/refresh/").status_code, 401)

    def test_logout_clears_cookies_and_blacklists_refresh(self):
        refresh = self.client.cookies["refresh_token"].value
        res = self.client.post("/api/logout/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.cookies["access_token"].value, "")
        self.assertEqual(self.client.get("/api/user/profile/").status_code, 401)
        self.client.cookies["refresh_token"] = refresh
        self.assertEqual(self.client.post("/api/token/refresh/").status_code, 401)

    def test_refresh_without_cookie_is_rejected(self):
        self.client.cookies.clear()
        self.assertEqual(self.client.post("/api/token/refresh/").status_code, 401)
