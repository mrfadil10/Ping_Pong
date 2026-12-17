import copy

from django.test import TestCase

from pages.models import GameResult, Tournament, UserProfile
from .helpers import PASSWORD, access_cookie, isolated, make_user

NAMES = ["Ann", "Ben", "Cat", "Dan", "Eve", "Fox", "Gus", "Hal"]


def bracket(goal=5):
    """A valid finished bracket where the first-listed player always wins 5-2."""
    matches = [{"a": NAMES[2 * i], "b": NAMES[2 * i + 1], "winner": "a", "score": [goal, 2]} for i in range(4)]
    matches.append({"a": "Ann", "b": "Cat", "winner": "b", "score": [1, goal]})
    matches.append({"a": "Eve", "b": "Gus", "winner": "a", "score": [goal, 0]})
    matches.append({"a": "Cat", "b": "Eve", "winner": "b", "score": [goal - 1, goal]})
    return {"goal": goal, "players": list(NAMES), "matches": matches}


@isolated
class TournamentTests(TestCase):
    def setUp(self):
        self.ann = make_user("host")
        self.client.cookies["access_token"] = access_cookie(self.ann).split("=", 1)[1]

    def post(self, data):
        return self.client.post("/api/tournaments/", data, content_type="application/json")

    def test_save_and_list(self):
        res = self.post(bracket())
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.json()["champion"], "Eve")
        listed = self.client.get("/api/tournaments/").json()
        self.assertEqual((listed["total"], listed["results"][0]["champion"]), (1, "Eve"))
        # Typed names are not accounts: nobody's stats or rating change.
        self.assertEqual(GameResult.objects.count(), 0)
        self.assertEqual(UserProfile.objects.get(user=self.ann).total_game, 0)

    def test_rejects_brackets_that_do_not_add_up(self):
        def broken(change):
            data = copy.deepcopy(bracket())
            change(data)
            return self.post(data).status_code

        self.assertEqual(broken(lambda d: d.update(goal=6)), 400)
        self.assertEqual(broken(lambda d: d["players"].pop()), 400)
        self.assertEqual(broken(lambda d: d["players"].__setitem__(1, "ann")), 400)      # duplicate, any case
        self.assertEqual(broken(lambda d: d["players"].__setitem__(1, "x" * 16)), 400)
        self.assertEqual(broken(lambda d: d["matches"][4].update(a="Ben")), 400)         # Ben lost his quarter-final
        self.assertEqual(broken(lambda d: d["matches"][6].update(winner=None)), 400)
        self.assertEqual(broken(lambda d: d["matches"][0].update(score=[4, 2])), 400)     # winner short of the goal
        self.assertEqual(broken(lambda d: d["matches"][0].update(score=[5, 5])), 400)
        self.assertEqual(broken(lambda d: d["matches"][0].update(score=[5, True])), 400)
        self.assertEqual(Tournament.objects.count(), 0)

    def test_private_to_the_host_and_removed_on_anonymize(self):
        self.post(bracket())
        other = make_user("someone")
        self.client.cookies["access_token"] = access_cookie(other).split("=", 1)[1]
        self.assertEqual(self.client.get("/api/tournaments/").json()["total"], 0)
        self.client.cookies["access_token"] = access_cookie(self.ann).split("=", 1)[1]
        export = self.client.get("/api/user/export/").json()
        self.assertEqual(export["tournaments_hosted"][0]["champion"], "Eve")
        self.assertEqual(self.client.post("/api/user/anonymize-data/", {"password": PASSWORD}).status_code, 200)
        self.assertEqual(Tournament.objects.count(), 0)

    def test_requires_sign_in(self):
        self.client.cookies.clear()
        self.assertEqual(self.client.get("/api/tournaments/").status_code, 401)
        self.assertEqual(self.post(bracket()).status_code, 401)
