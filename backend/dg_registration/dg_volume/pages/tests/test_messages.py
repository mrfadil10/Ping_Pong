from django.test import TestCase

from pages.models import PrivateMessageModel, UserProfile
from .helpers import access_cookie, isolated, make_user


@isolated
class PrivateMessageAccessTests(TestCase):
    def setUp(self):
        self.a, self.b, self.c = (make_user(n) for n in ("ann", "ben", "cat"))
        pa, pb = (UserProfile.objects.get(user=u) for u in (self.a, self.b))
        PrivateMessageModel.objects.create(sender=pa, receiver=pb, content="secret")

    def messages_seen_by(self, user, other):
        self.client.cookies["access_token"] = access_cookie(user).split("=", 1)[1]
        res = self.client.get("/api/loadmessages/", {"user1": "ann", "user2": other})
        self.client.cookies.clear()
        return res

    def test_requires_authentication(self):
        self.assertEqual(self.client.get("/api/loadmessages/", {"user1": "ann", "user2": "ben"}).status_code, 401)

    def test_participant_can_read(self):
        self.assertIn("secret", self.messages_seen_by(self.a, "ben").content.decode())

    def test_outsider_cannot_read_by_naming_both_users(self):
        res = self.messages_seen_by(self.c, "ben")   # cat asks for ann<->ben
        self.assertNotIn("secret", res.content.decode())
