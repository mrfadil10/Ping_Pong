import io
import json

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.test.client import BOUNDARY, MULTIPART_CONTENT, encode_multipart
from PIL import Image

from pages.models import UserProfile
from pages.stats import record_match
from .helpers import PASSWORD, access_cookie, isolated, make_user


def png(size=(8, 8)):
    buf = io.BytesIO()
    Image.new("RGB", size, "cyan").save(buf, "PNG")
    return SimpleUploadedFile("a.png", buf.getvalue(), content_type="image/png")


@isolated
class AccountTests(TestCase):
    def setUp(self):
        self.ann = make_user("ann")
        make_user("ben")
        self.client.cookies["access_token"] = access_cookie(self.ann).split("=", 1)[1]

    def put(self, **data):
        return self.client.put("/api/user/settings/", encode_multipart(BOUNDARY, data), content_type=MULTIPART_CONTENT)

    def test_email_change_needs_password_and_must_be_free(self):
        self.assertEqual(self.put(email="new@example.test").status_code, 400)
        self.assertEqual(self.put(email="ben@example.test", password=PASSWORD).status_code, 400)
        self.assertEqual(self.put(email="not-an-email", password=PASSWORD).status_code, 400)
        self.assertEqual(self.put(email="new@example.test", password=PASSWORD).status_code, 200)
        self.assertEqual(User.objects.get(pk=self.ann.pk).email, "new@example.test")
        # sending the unchanged email (any case) needs nothing
        self.assertEqual(self.put(email="NEW@example.test").status_code, 200)

    def test_avatar_must_be_a_small_image(self):
        fake = SimpleUploadedFile("x.png", b"not an image", content_type="image/png")
        self.assertEqual(self.put(profile_image=fake).status_code, 400)
        self.assertEqual(self.put(profile_image=png()).status_code, 200)
        self.assertTrue(UserProfile.objects.get(user=self.ann).profile_image.name.startswith("profile_images/"))

    def test_user_info(self):
        d = self.client.get("/api/user/UserInfo/").json()
        self.assertEqual((d["username"], d["has_password"]), ("ann", True))
        self.assertIn("date_joined", d)

    def test_export(self):
        record_match("ann", "ben", "ann", 5, 2, 0, 0)
        res = self.client.get("/api/user/export/")
        self.assertEqual(res.status_code, 200)
        self.assertIn("attachment", res["Content-Disposition"])
        d = json.loads(res.content)
        self.assertEqual(d["account"]["email"], "ann@example.test")
        self.assertEqual(d["matches"][0]["score"], "5-2")
        self.assertNotIn("password", json.dumps(d["account"]).replace("has_password", ""))

    def test_delete_now_needs_password_and_signs_out(self):
        self.assertEqual(self.client.delete("/api/user/UserDelete/", {"password": "nope"}, content_type="application/json").status_code, 400)
        res = self.client.delete("/api/user/UserDelete/", {"password": PASSWORD}, content_type="application/json")
        self.assertEqual(res.status_code, 200)
        self.assertFalse(User.objects.filter(username="ann").exists())
        self.assertEqual(res.cookies["access_token"].value, "")

    def test_deactivate_needs_password(self):
        self.assertEqual(self.client.post("/api/user/permanent-delete/", {}).status_code, 400)
        self.assertEqual(self.client.post("/api/user/permanent-delete/", {"password": PASSWORD}).status_code, 200)
        self.assertTrue(UserProfile.objects.get(user=self.ann).is_deleted)
