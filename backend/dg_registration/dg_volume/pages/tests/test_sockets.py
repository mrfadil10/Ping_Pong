import asyncio
import json

from asgiref.sync import sync_to_async
from channels.testing import WebsocketCommunicator
from django.test import TransactionTestCase

from backend.asgi import application
from pages.consumers import PongConsumer, achievements_for, requested_goal
from pages.models import ChatMessage, GameResult, UserProfile
from .helpers import access_cookie, isolated, make_user


async def connect(path, cookie=None, ok=True):
    """`cookie` is an access_token cookie string made in setUp (token creation writes to the DB)."""
    headers = [(b"cookie", cookie.encode())] if cookie else []
    comm = WebsocketCommunicator(application, path, headers=headers)
    connected, code = await comm.connect()
    if ok:
        assert connected, f"{path} refused ({code})"
    return comm, connected, code


async def latest(comm, wait=0.3):
    """Newest game state received within `wait` seconds (None if nothing arrived)."""
    last, loop = None, asyncio.get_event_loop()
    end = loop.time() + wait
    while loop.time() < end:
        if await comm.receive_nothing(timeout=0.02, interval=0.01):
            continue
        last = json.loads(await comm.receive_from(timeout=1))
    return last


class RuleTests(TransactionTestCase):
    def test_achievements_never_depend_on_order(self):
        self.assertEqual(achievements_for(0, 1), 0)
        self.assertEqual(achievements_for(0, 2), 1)   # level 2 before any win
        self.assertEqual(achievements_for(1, 2), 2)   # then the first win adds one
        self.assertEqual(achievements_for(50, 99), 8)  # capped

    def test_goal_is_limited_to_menu_choices(self):
        self.assertEqual(requested_goal({"query_string": b"goal=7"}), 7)
        self.assertEqual(requested_goal({"query_string": b"goal=1"}), 5)
        self.assertEqual(requested_goal({"query_string": b"goal=abc"}), 5)
        self.assertEqual(requested_goal({}), 5)


@isolated
class ChatSocketTests(TransactionTestCase):
    def setUp(self):
        self.ann_cookie = access_cookie(make_user("ann"))
        make_user("ben")

    async def test_refuses_anonymous(self):
        _, connected, code = await connect("/api/ws/chat/room1/", ok=False)
        self.assertFalse(connected)
        self.assertEqual(code, 4001)

    async def test_token_in_url_is_not_accepted(self):
        token = self.ann_cookie.split("=", 1)[1]
        _, connected, _ = await connect(f"/api/ws/chat/room1/?token={token}", ok=False)
        self.assertFalse(connected)

    async def test_sender_is_always_the_signed_in_user(self):
        comm, _, _ = await connect("/api/ws/chat/room1/", self.ann_cookie)
        await comm.receive_from(timeout=2)  # greeting
        await comm.send_to(text_data=json.dumps({"message": "hi", "sender": "ben"}))
        await comm.send_to(text_data="not json")
        await asyncio.sleep(0.3)
        senders = await sync_to_async(lambda: list(ChatMessage.objects.values_list("sender__user__username", flat=True)))()
        self.assertEqual(senders, ["ann"])
        await comm.disconnect()


@isolated
class PresenceTests(TransactionTestCase):
    def setUp(self):
        self.cookie = access_cookie(make_user("ann"))
        self.ben_cookie = access_cookie(make_user("ben"))

    async def is_online(self, name):
        profile = await sync_to_async(UserProfile.objects.get)(user__username=name)
        return profile.is_online

    async def test_online_until_the_last_tab_closes(self):
        tab1, _, _ = await connect("/api/ws/prvchat/ann/", self.cookie)
        tab2, _, _ = await connect("/api/ws/prvchat/ann/", self.cookie)
        self.assertTrue(await self.is_online("ann"))
        await tab1.disconnect()
        self.assertTrue(await self.is_online("ann"))
        await tab2.disconnect()
        self.assertFalse(await self.is_online("ann"))

    async def test_others_receive_the_online_list(self):
        ben, _, _ = await connect("/api/ws/prvchat/ben/", self.ben_cookie)
        await latest(ben, 0.2)
        ann, _, _ = await connect("/api/ws/prvchat/ann/", self.cookie)
        update = await latest(ben, 0.3)
        self.assertEqual(sorted(update["online_users"]), ["ann", "ben"])
        await ann.disconnect()
        self.assertEqual((await latest(ben, 0.3))["online_users"], ["ben"])
        await ben.disconnect()

    async def test_cannot_connect_as_someone_else(self):
        _, connected, code = await connect("/api/ws/prvchat/ben/", self.cookie, ok=False)
        self.assertFalse(connected)
        self.assertFalse(await self.is_online("ben"))


@isolated
class OnlineGameTests(TransactionTestCase):
    def setUp(self):
        PongConsumer.rooms.clear()
        self.cookies = {n: access_cookie(make_user(n)) for n in ("p1", "p2", "p3")}

    def tearDown(self):
        PongConsumer.rooms.clear()

    async def join(self, name, goal):
        comm, _, _ = await connect(f"/api/ws/pong/{name}/?goal={goal}", self.cookies[name])
        return comm

    async def test_players_are_paired_only_with_the_same_goal(self):
        p1 = await self.join("p1", 7)
        p2 = await self.join("p2", 9)
        p3 = await self.join("p3", 7)
        state = await latest(p1)
        self.assertEqual(state["score_max"], 7)
        self.assertEqual({state["paddles"]["user1"]["name"], state["paddles"]["user2"]["name"]}, {"p1", "p3"})
        self.assertIn((await latest(p2) or {"status": "waiting"})["status"], ("waiting",))
        for c in (p1, p2, p3):
            await c.disconnect()

    async def test_match_rules_while_running(self):
        p1 = await self.join("p1", 5)
        p2 = await self.join("p2", 5)
        await p1.send_to(text_data=json.dumps({"type": "score_max", "score_max": 1}))  # ignored
        await asyncio.sleep(4.3)  # countdown
        state = await latest(p1)
        self.assertEqual(state["status"], "running")
        self.assertEqual(state["score_max"], 5)

        # Flooding messages does not make a paddle faster.
        y0 = state["paddles"]["user1"]["y"], state["paddles"]["user2"]["y"]
        await p2.send_to(text_data=json.dumps({"type": "paddle_input", "direction": "down"}))
        for _ in range(200):
            await p1.send_to(text_data=json.dumps({"type": "paddle_input", "direction": "down"}))
        await asyncio.sleep(0.25)
        for c in (p1, p2):
            await c.send_to(text_data=json.dumps({"type": "paddle_input", "direction": "none"}))
        state = await latest(p1)
        moved = state["paddles"]["user1"]["y"] - y0[0], state["paddles"]["user2"]["y"] - y0[1]
        self.assertGreater(moved[1], 0)
        self.assertEqual(moved[0], moved[1])

        # Leaving mid-match is a recorded forfeit.
        await p1.disconnect()
        state = await latest(p2, 0.6)
        self.assertEqual(state["status"], "quit")
        result = await sync_to_async(GameResult.objects.get)()
        self.assertEqual(result.winner, "p2")
        loser = await sync_to_async(UserProfile.objects.get)(user__username="p1")
        self.assertEqual((loser.loss, loser.wins), (1, 0))
        # The player still there is told how their rating moved.
        winner_role = "user1" if state["paddles"]["user1"]["name"] == "p2" else "user2"
        self.assertEqual(state["ratings"][winner_role]["delta"],
                         result.player1_delta if result.player1 == "p2" else result.player2_delta)
        self.assertGreater(state["ratings"][winner_role]["delta"], 0)
        await p2.disconnect()

    async def test_can_queue_again_while_opponent_still_sees_the_result(self):
        p1 = await self.join("p1", 5)
        p2 = await self.join("p2", 5)
        await asyncio.sleep(4.3)
        await p1.disconnect()                 # forfeit; p2 stays on the result screen
        await latest(p2, 0.3)
        again = await self.join("p1", 5)      # "Find new match": accepted (join asserts it)
        p3 = await self.join("p3", 5)
        state = await latest(again, 0.5)
        self.assertEqual({state["paddles"]["user1"]["name"], state["paddles"]["user2"]["name"]}, {"p1", "p3"})
        for c in (again, p2, p3):
            await c.disconnect()

    async def finish_match(self, p1, p2):
        """Start a match and end it at once: the first player reaches the goal."""
        await asyncio.sleep(4.3)
        room = next(r for r in PongConsumer.rooms.values() if len(r['players']) == 2)
        room['game_state']['scores']['user1'] = room['score_max']
        for _ in range(30):
            state = await latest(p1, 0.1)
            if state and state.get("ratings"):
                return room, state
        self.fail("the result was never saved")

    async def test_rematch_starts_when_both_ask(self):
        p1 = await self.join("p1", 5)
        p2 = await self.join("p2", 5)
        room, state = await self.finish_match(p1, p2)
        self.assertEqual((state["status"], state["match"]), ("finished", 1))
        await p1.send_json_to({"type": "rematch"})
        state = await latest(p2, 0.3)
        self.assertEqual(state["status"], "finished")         # one ask is not enough
        self.assertEqual(len(state["rematch"]), 1)
        await p1.send_json_to({"type": "rematch"})            # asking twice changes nothing
        await p2.send_json_to({"type": "rematch"})
        state = await latest(p1, 0.3)
        self.assertEqual(state["match"], 2)
        self.assertEqual(state["scores"], {"user1": 0, "user2": 0})
        self.assertNotIn("ratings", state)
        self.assertEqual({state["paddles"]["user1"]["name"], state["paddles"]["user2"]["name"]}, {"p1", "p2"})
        # The rematch is a real match: it ends and is recorded like the first.
        _, state = await self.finish_match(p1, p2)
        self.assertEqual(state["match"], 2)
        self.assertEqual(await sync_to_async(GameResult.objects.count)(), 2)
        for c in (p1, p2):
            await c.disconnect()

    async def test_no_rematch_once_the_opponent_left(self):
        p1 = await self.join("p1", 5)
        p2 = await self.join("p2", 5)
        room, _ = await self.finish_match(p1, p2)
        await p2.disconnect()
        state = await latest(p1, 0.3)
        self.assertTrue(state["opponent_left"])
        await p1.send_json_to({"type": "rematch"})
        self.assertIsNone(await latest(p1, 0.3))              # ignored: nothing new is sent
        self.assertEqual((room['game_state']['status'], room['matches']), ("finished", 1))
        self.assertEqual(await sync_to_async(GameResult.objects.count)(), 1)
        await p1.disconnect()

    async def test_rematch_only_after_a_finished_match(self):
        p1 = await self.join("p1", 5)
        p2 = await self.join("p2", 5)
        await asyncio.sleep(0.2)
        for c in (p1, p2):
            await c.send_json_to({"type": "rematch"})
        state = await latest(p1, 0.3)
        self.assertEqual(state.get("match"), 1)
        self.assertFalse(state.get("rematch"))
        for c in (p1, p2):
            await c.disconnect()

    async def test_second_tab_cannot_join_a_live_match(self):
        p1 = await self.join("p1", 5)
        _, connected, code = await connect("/api/ws/pong/p1/?goal=5", self.cookies["p1"], ok=False)
        self.assertFalse(connected)
        self.assertEqual(code, 4009)
        await p1.disconnect()

    async def test_leaving_during_countdown_records_nothing(self):
        p1 = await self.join("p1", 5)
        p2 = await self.join("p2", 5)
        await asyncio.sleep(0.3)
        await p1.disconnect()
        await latest(p2, 0.3)
        self.assertEqual(await sync_to_async(GameResult.objects.count)(), 0)
        await p2.disconnect()
