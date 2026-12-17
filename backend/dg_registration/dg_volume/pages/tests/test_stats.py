from io import StringIO
from unittest import mock

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase
from django.test.client import BOUNDARY, MULTIPART_CONTENT, encode_multipart

from pages.models import GameResult, UserProfile
from pages.stats import (PLACEMENT_GAMES, START_RATING, apply_result, empty_stats, is_ranked,
                         rating_change, record_match)
from .helpers import PASSWORD, access_cookie, isolated, make_user


def profile(name):
    return UserProfile.objects.get(user__username=name)


class ApplyResultTests(TestCase):
    def test_win_then_loss(self):
        s = apply_result(empty_stats(), True, 5, 3)
        self.assertEqual((s['wins'], s['loss'], s['percent'], s['consecutive_wins']), (1, 0, 35, 1))
        self.assertGreater(s['score'], START_RATING)
        s = apply_result(s, False, 2, 5)
        self.assertEqual((s['wins'], s['loss'], s['consecutive_wins'], s['max_consecutive_wins']), (1, 1, 0, 1))
        self.assertEqual(len(s['score_table']), 2)
        self.assertEqual(s['score_table'][-1], s['score'])
        self.assertEqual(s['total_game'], 2)

    def test_levels_up(self):
        s = apply_result(empty_stats(), False, 0, 9)
        for _ in range(3):
            s = apply_result(s, True, 5, 0)
        self.assertEqual((s['level'], s['percent']), (1, 7))   # 12+35+35+35 crosses 100


class RatingTests(TestCase):
    def test_even_match_is_zero_sum(self):
        win = rating_change(1000, 1000, True, 0, 5, 4)
        loss = rating_change(1000, 1000, False, 0, 4, 5)
        self.assertEqual(win, -loss)
        self.assertGreater(win, 0)

    def test_upsets_pay_more_than_expected_wins(self):
        upset = rating_change(1000, 1300, True, 20, 5, 4)
        expected_win = rating_change(1300, 1000, True, 20, 5, 4)
        self.assertGreater(upset, 3 * expected_win)
        self.assertGreaterEqual(expected_win, 1)             # a win never gains nothing

    def test_margin_and_new_players(self):
        self.assertGreater(rating_change(1000, 1000, True, 20, 5, 0), rating_change(1000, 1000, True, 20, 5, 4))
        self.assertGreater(rating_change(1000, 1000, True, 0, 5, 4), rating_change(1000, 1000, True, 20, 5, 4))

    def test_rating_floor(self):
        self.assertEqual(105 + rating_change(105, 105, False, 50, 0, 5), 100)
        self.assertEqual(rating_change(105, 2000, False, 50, 0, 5), -1)   # losing to a far stronger player costs little

    def test_placement(self):
        self.assertFalse(is_ranked(PLACEMENT_GAMES - 1))
        self.assertTrue(is_ranked(PLACEMENT_GAMES))


@isolated
class RecordMatchTests(TestCase):
    def setUp(self):
        make_user("ann")
        make_user("ben")

    def test_counters_match_history(self):
        record_match("ann", "ben", "ann", 5, 3, 0, 0)
        record_match("ben", "ann", "ben", 5, 1, 0, 0)
        record_match("ann", "ben", "ann", 5, 4, 0, 0)
        ann, ben = profile("ann"), profile("ben")
        self.assertEqual((ann.total_game, ann.wins, ann.loss), (3, 2, 1))
        self.assertEqual((ben.total_game, ben.wins, ben.loss), (3, 1, 2))
        self.assertEqual(ann.games.count(), 3)
        before = {f: getattr(ann, f) for f in ('level', 'percent', 'score', 'score_table', 'max_consecutive_wins')}
        games_before = list(GameResult.objects.order_by('id').values_list('player1_rating', 'player1_delta'))
        call_command('rebuild_stats', stdout=StringIO())
        ann.refresh_from_db()
        self.assertEqual({f: getattr(ann, f) for f in before}, before)
        self.assertEqual(list(GameResult.objects.order_by('id').values_list('player1_rating', 'player1_delta')),
                         games_before)

    def test_ratings_are_stored_and_zero_sum_for_new_players(self):
        game = record_match("ann", "ben", "ann", 5, 3, 0, 0)
        ann, ben = profile("ann"), profile("ben")
        self.assertEqual(game.player1_rating, ann.score)
        self.assertEqual(game.player2_rating, ben.score)
        self.assertEqual(game.player1_delta, -game.player2_delta)
        self.assertEqual(ann.score - START_RATING, game.player1_delta)

    def test_all_or_nothing(self):
        with mock.patch('pages.stats.apply_result', side_effect=RuntimeError):
            with self.assertRaises(RuntimeError):
                record_match("ann", "ben", "ann", 5, 3, 0, 0)
        self.assertEqual(GameResult.objects.count(), 0)
        self.assertEqual(profile("ann").total_game, 0)

    def test_rebuild_fixes_drift(self):
        GameResult.objects.create(player1="ann", player2="ben", winner="ann", player1_score=5, player2_score=0,
                                  player1_fit=0, player2_fit=0)
        UserProfile.objects.filter(user__username="ann").update(wins=9, total_game=9)
        call_command('rebuild_stats', stdout=StringIO())
        ann = profile("ann")
        self.assertEqual((ann.total_game, ann.wins, ann.loss), (1, 1, 0))
        self.assertGreater(ann.score, START_RATING)
        self.assertEqual(GameResult.objects.get().player1_rating, ann.score)


@isolated
class SettingsTests(TestCase):
    def setUp(self):
        self.ann = make_user("ann")
        make_user("ben")
        self.client.cookies["access_token"] = access_cookie(self.ann).split("=", 1)[1]
        record_match("ann", "ben", "ann", 5, 3, 0, 0)

    def put(self, **data):
        return self.client.put("/api/user/settings/", encode_multipart(BOUNDARY, data),
                               content_type=MULTIPART_CONTENT)

    def test_rename_keeps_history(self):
        self.assertEqual(self.put(username="annie").status_code, 200)
        self.assertEqual(GameResult.objects.get().player1, "annie")
        self.assertEqual(GameResult.objects.get().winner, "annie")
        res = self.client.get("/api/gameresults/", {"username": "annie"})
        self.assertEqual((res.json()["total"], res.json()["wins"]), (1, 1))

    def test_rename_rejects_taken_or_bad_names(self):
        self.assertEqual(self.put(username="BEN").status_code, 400)
        self.assertEqual(self.put(username="a b").status_code, 400)
        self.assertEqual(self.put(username="x" * 16).status_code, 400)
        self.assertEqual(User.objects.get(pk=self.ann.pk).username, "ann")

    def test_password_change_needs_current_password(self):
        self.assertEqual(self.put(password="wrong", new_password="Another-pass-987!").status_code, 400)
        self.assertEqual(self.put(password=PASSWORD, new_password="short").status_code, 400)
        self.assertEqual(self.put(password=PASSWORD, new_password="Another-pass-987!").status_code, 200)
        self.assertTrue(User.objects.get(pk=self.ann.pk).check_password("Another-pass-987!"))

    def test_anonymize_twice_and_no_known_password(self):
        self.assertEqual(self.client.post("/api/user/anonymize-data/").status_code, 400)   # password needed
        self.assertEqual(self.client.post("/api/user/anonymize-data/", {"password": PASSWORD}).status_code, 200)
        ben = make_user("ben2")
        self.client.cookies["access_token"] = access_cookie(ben).split("=", 1)[1]
        self.assertEqual(self.client.post("/api/user/anonymize-data/", {"password": PASSWORD}).status_code, 200)
        ann = User.objects.get(pk=self.ann.pk)
        self.assertEqual(ann.username, f"anonymized_{ann.pk}")
        self.assertFalse(ann.has_usable_password())
        self.assertEqual(GameResult.objects.get().player1, ann.username)


@isolated
class StatsEndpointTests(TestCase):
    def setUp(self):
        self.ann = make_user("ann")
        make_user("ben")
        make_user("cat")
        self.client.cookies["access_token"] = access_cookie(self.ann).split("=", 1)[1]
        # ann: W W W L W W vs ben/cat
        for p2, winner, s in [("ben", "ann", (5, 1)), ("ben", "ann", (5, 2)), ("cat", "ann", (5, 0)),
                              ("ben", "ben", (3, 5)), ("cat", "ann", (5, 4)), ("ben", "ann", (5, 3))]:
            record_match("ann", p2, winner, s[0], s[1], 0, 0)

    def test_summary(self):
        res = self.client.get("/api/stats/")
        self.assertEqual(res.status_code, 200)
        d = res.json()
        self.assertEqual((d["games"], d["wins"], d["losses"], d["win_rate"]), (6, 5, 1, 83.3))
        self.assertEqual(d["current_streak"], {"type": "W", "count": 2})
        self.assertEqual(d["best_win_streak"], 3)
        self.assertEqual((d["points_for"], d["points_against"]), (28, 15))
        self.assertEqual({k: d["rivals"][0][k] for k in ("opponent", "games", "wins", "losses")}, {"opponent": "ben", "games": 4, "wins": 3, "losses": 1})
        self.assertEqual([f["won"] for f in d["form"]], [True, True, False, True, True, True])
        self.assertEqual(d["timeline"][-1]["rating"], profile("ann").score)
        self.assertEqual(sum(t["delta"] for t in d["timeline"]), profile("ann").score - START_RATING)
        self.assertEqual((d["rating"], d["ranked"], d["rank"], d["placement_left"]), (profile("ann").score, True, 1, 0))

    def test_other_player_and_unknown(self):
        d = self.client.get("/api/stats/", {"username": "ben"}).json()
        self.assertEqual((d["games"], d["wins"], d["current_streak"]), (4, 1, {"type": "L", "count": 1}))
        cat = self.client.get("/api/stats/", {"username": "cat"}).json()
        self.assertEqual((cat["ranked"], cat["rank"], cat["placement_left"]), (False, None, 1))
        self.assertEqual(self.client.get("/api/stats/", {"username": "nobody"}).status_code, 404)
        self.client.cookies.clear()
        self.assertEqual(self.client.get("/api/stats/").status_code, 401)
