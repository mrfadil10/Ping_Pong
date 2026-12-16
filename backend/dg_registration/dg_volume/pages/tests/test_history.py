from django.test import TestCase

from pages.models import GameResult
from .helpers import access_cookie, isolated, make_user


def game(p1, p2, winner, s1=5, s2=3):
    return GameResult.objects.create(player1=p1, player2=p2, winner=winner, player1_score=s1, player2_score=s2,
                                     player1_fit=0, player2_fit=0)


@isolated
class MatchHistoryTests(TestCase):
    def setUp(self):
        ann = make_user("ann")
        make_user("ben")
        make_user("cat")
        self.client.cookies["access_token"] = access_cookie(ann).split("=", 1)[1]
        # 12 games for ann: 7 against ben (ann wins 4), 5 against cat (ann wins 1)
        self.ids = []
        for i in range(7):
            self.ids.append(game("ann", "ben", "ann" if i < 4 else "ben").id)
        for i in range(5):
            self.ids.append(game("cat", "ann", "ann" if i == 0 else "cat").id)
        game("ben", "cat", "ben")   # not ann's

    def history(self, **params):
        res = self.client.get("/api/gameresults/", params)
        self.assertEqual(res.status_code, 200)
        return res.json()

    def test_requires_sign_in(self):
        self.client.cookies.clear()
        self.assertEqual(self.client.get("/api/gameresults/", {"username": "ann"}).status_code, 401)

    def test_newest_first_ten_per_page(self):
        first = self.history(username="ann")
        self.assertEqual((first["total"], first["pages"], first["page"]), (12, 2, 1))
        self.assertEqual([g["id"] for g in first["results"]], list(reversed(self.ids))[:10])
        second = self.history(username="ann", page=2)
        self.assertEqual([g["id"] for g in second["results"]], list(reversed(self.ids))[10:])

    def test_record_counts_all_pages(self):
        data = self.history(username="ann", page_size=3)
        self.assertEqual((data["wins"], data["losses"]), (5, 7))
        self.assertEqual(len(data["results"]), 3)

    def test_head_to_head(self):
        data = self.history(username="ann", vs="ben")
        self.assertEqual((data["total"], data["wins"], data["losses"]), (7, 4, 3))
        self.assertTrue(all({g["player1"], g["player2"]} == {"ann", "ben"} for g in data["results"]))

    def test_bad_paging_values_are_clamped(self):
        self.assertEqual(self.history(username="ann", page=99)["page"], 2)
        self.assertEqual(self.history(username="ann", page="x")["page"], 1)
        self.assertEqual(len(self.history(username="ann", page_size=1000)["results"]), 12)

    def test_no_games(self):
        data = self.history(username="nobody")
        self.assertEqual((data["results"], data["total"], data["pages"]), ([], 0, 1))

    def test_username_required(self):
        self.assertEqual(self.client.get("/api/gameresults/").status_code, 400)
