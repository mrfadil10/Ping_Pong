from django.test import TestCase

from pages.models import UserProfile
from pages.stats import PLACEMENT_GAMES
from .helpers import access_cookie, isolated, make_user


@isolated
class LeaderboardTests(TestCase):
    def setUp(self):
        self.me = make_user("lb_me")
        for name, rating, games in (("lb_a", 1010, 4), ("lb_b", 1090, 6), ("lb_c", 1070, 3),
                                    ("lb_d", 1070, 5), ("lb_new", 1200, 2), ("lb_gone", 1999, 9),
                                    ("lb_low", 900, 3)):
            make_user(name)
            UserProfile.objects.filter(user__username=name).update(score=rating, total_game=games)
        UserProfile.objects.filter(user__username="lb_gone").update(is_deleted=True)

    def test_top_is_public_and_only_ranked_players(self):
        res = self.client.get("/api/leaderboard/top/")
        self.assertEqual(res.status_code, 200)
        rows = res.json()
        # lb_new has the highest rating but is still in placement; lb_c and lb_d tie.
        self.assertEqual([r["username"] for r in rows], ["lb_b", "lb_c", "lb_d"])
        self.assertEqual([r["rank"] for r in rows], [1, 2, 2])
        self.assertEqual(set(rows[0]), {"username", "profile_image", "level", "rating", "wins", "loss",
                                        "games", "ranked", "rank", "placement_left"})

    def test_full_table_ranked_first_then_placement(self):
        self.assertEqual(self.client.get("/api/user/leaderboard/").status_code, 401)
        self.client.cookies["access_token"] = access_cookie(self.me).split("=", 1)[1]
        rows = self.client.get("/api/user/leaderboard/").json()
        names = [r["username"] for r in rows]
        self.assertEqual(names[:5], ["lb_b", "lb_c", "lb_d", "lb_a", "lb_low"])
        self.assertEqual(names[5:], ["lb_new", "lb_me"])     # most games played first
        self.assertNotIn("lb_gone", names)
        new = rows[5]
        self.assertEqual((new["ranked"], new["rank"], new["placement_left"]), (False, None, PLACEMENT_GAMES - 2))
        self.assertNotIn("friends", rows[0])
        self.assertNotIn("blocked_friends", rows[0])
