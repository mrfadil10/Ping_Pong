from django.test import TestCase

from pages.models import UserProfile
from .helpers import access_cookie, isolated, make_user


@isolated
class LeaderboardTests(TestCase):
    def setUp(self):
        self.me = make_user("lb_me")
        for name, score, games in (("lb_a", 50, 4), ("lb_b", 90, 6), ("lb_c", 70, 3),
                                   ("lb_d", 60, 2), ("lb_new", 0, 0), ("lb_gone", 999, 9)):
            make_user(name)
            UserProfile.objects.filter(user__username=name).update(score=score, total_game=games)
        UserProfile.objects.filter(user__username="lb_gone").update(is_deleted=True)

    def test_top_is_public_and_only_the_podium(self):
        res = self.client.get("/api/leaderboard/top/")
        self.assertEqual(res.status_code, 200)
        rows = res.json()
        self.assertEqual([r["username"] for r in rows], ["lb_b", "lb_c", "lb_d"])
        self.assertEqual(set(rows[0]), {"username", "profile_image", "level", "score", "wins", "loss"})

    def test_full_table_needs_sign_in_and_hides_social_lists(self):
        self.assertEqual(self.client.get("/api/user/leaderboard/").status_code, 401)
        self.client.cookies["access_token"] = access_cookie(self.me).split("=", 1)[1]
        rows = self.client.get("/api/user/leaderboard/").json()
        names = [r["username"] for r in rows]
        self.assertEqual(names[:2], ["lb_b", "lb_c"])
        self.assertNotIn("lb_gone", names)
        self.assertIn("lb_new", names)
        self.assertNotIn("friends", rows[0])
        self.assertNotIn("blocked_friends", rows[0])
