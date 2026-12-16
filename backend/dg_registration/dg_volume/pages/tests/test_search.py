from django.test import TestCase

from pages.models import UserProfile
from .helpers import access_cookie, isolated, make_user


@isolated
class PlayerSearchTests(TestCase):
    def setUp(self):
        me = make_user("searcher")
        for name in ("nova", "supernova", "novak", "bob", "gone_nova"):
            make_user(name)
        UserProfile.objects.filter(user__username="gone_nova").update(is_deleted=True)
        self.client.cookies["access_token"] = access_cookie(me).split("=", 1)[1]

    def search(self, q):
        res = self.client.get("/api/players/search/", {"q": q})
        self.assertEqual(res.status_code, 200)
        return [r["username"] for r in res.json()["results"]]

    def test_best_matches_first_and_deleted_hidden(self):
        self.assertEqual(self.search("NOVA"), ["nova", "novak", "supernova"])

    def test_empty_query_and_fields(self):
        self.assertEqual(self.search("  "), [])
        r = self.client.get("/api/players/search/", {"q": "bob"}).json()["results"][0]
        self.assertEqual(set(r), {"username", "image", "level", "is_online"})

    def test_requires_sign_in(self):
        self.client.cookies.clear()
        self.assertEqual(self.client.get("/api/players/search/", {"q": "bob"}).status_code, 401)

    def test_profiles_do_not_expose_friend_emails(self):
        me = UserProfile.objects.get(user__username="searcher")
        me.friends.add(UserProfile.objects.get(user__username="bob").user)
        data = self.client.get("/api/friend_profile/searcher/").json()
        self.assertEqual(data["friends"][0]["username"], "bob")
        self.assertNotIn("email", data["friends"][0])
