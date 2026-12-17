# consumers.py
from channels.generic.websocket import AsyncWebsocketConsumer
import json

from .models import ChatMessage, PrivateMessageModel, Conversation, Notifications, BlockedList
from django.contrib.auth import get_user_model

from asgiref.sync import sync_to_async
from .models import UserProfile
from . import presence


# --------------------------------------->> Game start
import random
import asyncio
import uuid
from .stats import achievements_for, record_match  # noqa: F401 (achievements_for is re-exported)
import logging

logger = logging.getLogger(__name__)

ALLOWED_GOALS = (5, 7, 9)   # "First to" choices offered by the game menu
DEFAULT_GOAL = 5
PADDLE_SPEED = 6            # pixels per server tick (60 ticks/s), the same for everyone


def requested_goal(scope):
    """The goal the client asked for via ?goal=N, limited to the allowed choices."""
    from urllib.parse import parse_qs
    query = parse_qs(scope.get('query_string', b'').decode())
    try:
        goal = int(query.get('goal', [DEFAULT_GOAL])[0])
    except (TypeError, ValueError):
        return DEFAULT_GOAL
    return goal if goal in ALLOWED_GOALS else DEFAULT_GOAL


class PongConsumer(AsyncWebsocketConsumer):
    rooms = {}
    last_collision_user = {}

    async def connect(self):
        self.goal = requested_goal(self.scope)
        self.all_names = self.scope['url_route']['kwargs']['room_name']
        parts = self.all_names.split('_')
        if len(parts) == 3:
            self.username, self.sender, self.receiver = parts
        else:
            self.username = self.all_names
            self.sender = self.receiver = "null"

        auth_user = self.scope.get("user")
        if not auth_user or not auth_user.is_authenticated or auth_user.username != self.username:
            await self.close(code=4001)
            return

        try:
            self.user_obj = await sync_to_async(UserProfile.objects.select_related('user').get)(user__username=self.username)
        except UserProfile.DoesNotExist:
            await self.close(code=4004)
            return
        self.profile_image = self.user_obj.profile_image.name

        # One live match per user. Only open connections count: someone still looking at the
        # result of a finished match must be able to queue again.
        for room in self.rooms.values():
            if any(player.username == self.username for player in room['players'].values()):
                await self.close(code=4009)
                return
        # Case 1: self.username equals self.sender (create a new room and add username)
        if self.username == self.sender:
            self.room_name = f'invite_pong_room_{uuid.uuid4().hex[:8]}'
            self.rooms[self.room_name] = self.create_new_room(self.goal)
            room = self.rooms[self.room_name]

        # Case 2: self.username equals self.receiver (join a room with the sender)
        elif self.username == self.receiver:
            available_room = None
            for room_name, room in self.rooms.items():
                if (self.sender in room['players_name'].values() and len(room['players']) == 1
                        and room['game_state']['status'] == 'waiting'):
                    available_room = room_name
                    break
            if available_room:
                self.room_name = available_room
                room = self.rooms[self.room_name]
            else:
                # Handle case where no room with sender exists
                await self.close()
                return

        # Case 3: self.username equals self.all_names
        elif self.username == self.all_names:
            # Look for an available room with one player
            available_room = None
            # Only pair players who chose the same goal, and never into a match that is over
            # (its last player may still be looking at the result).
            for room_name, room in self.rooms.items():
                if (len(room['players']) == 1 and "invite" not in room_name and room['score_max'] == self.goal
                        and room['game_state']['status'] == 'waiting'):
                    available_room = room_name
                    break
            if available_room:
                self.room_name = available_room
            else:
                # Create a new room
                self.room_name = f'pong_room_{uuid.uuid4().hex[:8]}'
                self.rooms[self.room_name] = self.create_new_room(self.goal)
            room = self.rooms[self.room_name]
        else:
            await self.close(code=4000)
            return

        self.room_group_name = f'game_{self.room_name}'

        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()

        if len(room['players']) < 2:
            self.user_role = 'user1' if 'user1' not in room['players'] else 'user2'
            room['players'][self.user_role] = self
            room['players_name'][self.user_role] = self.username
            room['players_photo'][self.user_role] = self.profile_image
            # print(f"WebSocket connection accepted for {self.channel_name} as {self.user_role} in room {self.room_name}")
            if len(room['players']) == 2:
                self.start_match(room)
            else:
                room['game_state']['status'] = 'waiting'
        else:
            # This shouldn't happen, but just in case
            await self.close()
            return
        await self.send_game_state()

    def start_match(self, room):
        """A fresh match between the two players in the room (also used for a rematch)."""
        room['matches'] = room.get('matches', 0) + 1
        room['rematch'] = set()
        room['game_state'] = self.create_new_game_state(room['score_max'])
        room['game_state']['match'] = room['matches']
        room['inputs'] = {'user1': None, 'user2': None}
        for role in ('user1', 'user2'):
            room['game_state']['paddles'][role]['name'] = room['players_name'][role]
            room['game_state']['paddles'][role]['photo'] = room['players_photo'][role]
        room['game_loop_task'] = asyncio.create_task(self.game_loop(room))

    async def request_rematch(self, room):
        """After a finished match each player can ask for another, while both are still here."""
        state = room['game_state']
        if state['status'] != 'finished' or len(room['players']) != 2:
            return
        room['rematch'].add(self.user_role)
        state['rematch'] = sorted(room['rematch'])
        self.start_rematch_if_agreed(room)
        await self.send_game_state()

    def start_rematch_if_agreed(self, room):
        """Both asked, and the last result is saved (its rating change is on the card)."""
        state = room['game_state']
        if (state['status'] == 'finished' and 'ratings' in state
                and len(room['rematch']) == 2 and len(room['players']) == 2):
            self.start_match(room)

    def create_new_room(self, score_max=DEFAULT_GOAL):
        # The goal is fixed when the room is created; players cannot change it later.
        return {
            'players': {},
            'game_loop_task': None,
            'players_name': {},
            'players_photo': {},
            'score_max': score_max,
            'matches': 0,
            'rematch': set(),
            'inputs': {'user1': None, 'user2': None},
            'game_state': self.create_new_game_state(score_max)
        }

    def create_new_game_state(self, score_max=DEFAULT_GOAL):
        return {
            'canvas': {'width': 800, 'height': 500},
            'ball': {
                'x': 400, 'y': 250, 'dx': 5, 'dy': 5, 'radius': 10,
                'velocityX': 5, 'velocityY': 5, 'speed': 0, 'fit_u1' : 0, 'fit_u2' : 0
            },
            'paddles': {
                'user1': {'photo': '', 'name': '', 'x': 0, 'y': 200, 'width': 10, 'height': 100},
                'user2': {'photo': '', 'name': '', 'x': 790, 'y': 200, 'width': 10, 'height': 100}
            },
            'scores': {'user1': 0, 'user2': 0},
            'winner': 'none',
            'score_max': score_max,
            'status': 'waiting'
        }

    async def disconnect(self, close_code):
        if hasattr(self, 'room_name') and self.room_name in self.rooms:
            room = self.rooms[self.room_name]
            state = room['game_state']
            was_running = state['status'] == 'running' and len(room['players']) == 2
            # A finished match may still be saving its result, so let that task complete.
            if room['game_loop_task'] and state['status'] != 'finished':
                room['game_loop_task'].cancel()
            room['game_loop_task'] = None
            if hasattr(self, 'user_role') and room['players'].get(self.user_role) is self:
                del room['players'][self.user_role]
                room['players_name'].pop(self.user_role, None)
            if was_running and hasattr(self, 'user_role'):
                # Leaving a running match is a forfeit: the opponent wins and it is recorded.
                other = 'user2' if self.user_role == 'user1' else 'user1'
                state['scores'][other] = state['score_max']
                state['winner'] = 'W1' if other == 'user1' else 'W2'
                state['status'] = 'quit'
                try:
                    await self.save_game_result(room, other, state['scores']['user1'], state['scores']['user2'],
                                                state['ball']['fit_u1'], state['ball']['fit_u2'])
                except Exception as e:
                    logger.exception("Could not record forfeit in room %s: %s", self.room_name, e)
            elif state['status'] != 'finished':
                state['status'] = 'quit'
            else:
                state['rematch'] = []
                state['opponent_left'] = True   # no rematch possible any more
            if len(room['players']) == 0:
                del self.rooms[self.room_name]
                self.last_collision_user.pop(self.room_name, None)
            else:
                await self.send_game_state()
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )

    async def receive(self, text_data):
        if not hasattr(self, 'room_name'):
            for room_name, room in self.rooms.items():
                if self.username in room['players_name'].values():
                    self.room_name = room_name
                    break
        if not hasattr(self, 'room_name') or self.room_name not in self.rooms:
            return
        room = self.rooms[self.room_name]
        try:
            data = json.loads(text_data)
        except (TypeError, ValueError):
            return
        if not isinstance(data, dict) or not hasattr(self, 'user_role'):
            return
        # The client only says which way it is holding; the game loop moves the paddle
        # at a fixed speed, so sending more messages does not make a paddle faster.
        if data.get('type') == 'paddle_input':
            direction = data.get('direction')
            room['inputs'][self.user_role] = direction if direction in ('up', 'down') else None
        elif data.get('type') == 'rematch':
            await self.request_rematch(room)

    async def send_game_state(self):
        room = self.rooms[self.room_name]
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'game_update',
                'game_state': room['game_state']
            }
        )

    async def game_update(self, event):
        await self.send(text_data=json.dumps(event['game_state']))

    def reset_ball(self):
        room = self.rooms[self.room_name]
        ball = room['game_state']['ball']
        canvas = room['game_state']['canvas']
        paddles = room['game_state']['paddles']
        ball['x'] = canvas['width'] / 2
        ball['y'] = canvas['height'] / 2
        ball['speed'] = 0
        ball['velocityX'] = 5 if random.random() > 0.5 else -5
        ball['velocityY'] = 5 if random.random() > 0.5 else -5
        paddles['user1']['y'] = canvas['height'] / 2 - paddles['user1']['height'] / 2
        paddles['user2']['y'] = canvas['height'] / 2 - paddles['user2']['height'] / 2

    def collision(self, ball, paddle):
        return (
            ball['x'] + ball['radius'] > paddle['x'] and
            ball['x'] - ball['radius'] < paddle['x'] + paddle['width'] and
            ball['y'] + ball['radius'] > paddle['y'] and
            ball['y'] - ball['radius'] < paddle['y'] + paddle['height']
        )

    @sync_to_async
    def save_game_result(self, room, winner, user1_score, user2_score, fit_u1, fit_u2):
        state = room['game_state']
        paddles = state['paddles']
        name1, name2 = paddles['user1']['name'], paddles['user2']['name']
        game = record_match(name1, name2, name1 if winner == 'user1' else name2,
                            user1_score, user2_score, fit_u1, fit_u2)
        # Sent with the next state so each result card can show the rating change.
        state['ratings'] = {
            'user1': {'rating': game.player1_rating, 'delta': game.player1_delta},
            'user2': {'rating': game.player2_rating, 'delta': game.player2_delta},
        }

    async def game_loop(self, room):
        try:
            self.last_collision_user[self.room_name] = None
            room = self.rooms[self.room_name]
            await asyncio.sleep(2)
            room['game_state']['status'] = 'running'
            await self.send_game_state()
            await asyncio.sleep(2)
            while True:
                if self.room_name not in self.rooms:
                    return
                room = self.rooms[self.room_name]
                if len(room['players']) < 2:
                    room['game_state']['status'] = 'waiting'
                    await self.send_game_state()
                    return
                if room['game_state']['scores']['user2'] == room['game_state']['score_max']:
                    room['game_state']['winner'] = 'W2' 
                    room['game_state']['status'] = 'finished'
                    await self.send_game_state()
                    await self.save_game_result(room, 'user2', room['game_state']['scores']['user1'], room['game_state']['scores']['user2'], room['game_state']['ball']['fit_u1'], room['game_state']['ball']['fit_u2'])
                    self.start_rematch_if_agreed(room)   # both may have asked while it saved
                    await self.send_game_state()
                    return
                if room['game_state']['scores']['user1'] == room['game_state']['score_max']:
                    room['game_state']['winner'] = 'W1'
                    room['game_state']['status'] = 'finished'
                    await self.send_game_state()
                    await self.save_game_result(room, 'user1', room['game_state']['scores']['user1'], room['game_state']['scores']['user2'], room['game_state']['ball']['fit_u1'], room['game_state']['ball']['fit_u2'])
                    self.start_rematch_if_agreed(room)   # both may have asked while it saved
                    await self.send_game_state()
                    return
                ball = room['game_state']['ball']
                canvas = room['game_state']['canvas']
                paddles = room['game_state']['paddles']
                for role in ('user1', 'user2'):
                    step = {'up': -PADDLE_SPEED, 'down': PADDLE_SPEED}.get(room['inputs'].get(role), 0)
                    if step:
                        max_y = canvas['height'] - paddles[role]['height']
                        paddles[role]['y'] = min(max_y, max(0, paddles[role]['y'] + step))
                # Ball collision with top and bottom
                if ball['y'] + ball['radius'] > canvas['height'] or ball['y'] - ball['radius'] < 0:
                    ball['velocityY'] = -ball['velocityY']
                # Update ball position
                ball['x'] += ball['velocityX']
                ball['y'] += ball['velocityY']
                # Determine which user's paddle to check
                user = 'user1' if ball['x'] + ball['radius'] < canvas['width'] / 2 else 'user2'
                paddle = paddles[user]
                # Ball collision with paddles or scoring
                if ball['x'] + ball['radius'] > canvas['width'] - paddles['user1']['width'] or ball['x'] - ball['radius'] < paddles['user1']['width']:
                    if self.collision(ball, paddle):
                        if self.last_collision_user[self.room_name] != user:
                            self.last_collision_user[self.room_name] = user
                            ball['velocityX'] = -ball['velocityX']
                            if user == 'user1':
                                ball['fit_u1'] += 1
                            else:
                                ball['fit_u2'] += 1
                    else:
                        if ball['x'] - ball['radius'] < 0:
                            room['game_state']['scores']['user2'] += 1
                            self.reset_ball()
                            self.last_collision_user[self.room_name] = None
                            await self.send_game_state()
                        elif ball['x'] + ball['radius'] > canvas['width']:
                            room['game_state']['scores']['user1'] += 1
                            self.reset_ball()
                            self.last_collision_user[self.room_name] = None
                            await self.send_game_state()

                await self.send_game_state()
                await asyncio.sleep(1/60)  # 60 FPS
        except asyncio.CancelledError:
            logger.debug("Game loop was cancelled for room %s", self.room_name)
        except Exception as e:
            logger.exception("Error in game loop for room %s: %s", self.room_name, e)


# --------------------------------------->> Game end

#================================================================================ idryab ================================================================================
class chat(AsyncWebsocketConsumer):
    async def connect(self):
        # This could be based on the user or room name
        # self.room_name = 'default_room'  # You might use a dynamic room name
        auth_user = self.scope.get("user")
        if not auth_user or not auth_user.is_authenticated:
            await self.close(code=4001)
            return
        self.username = auth_user.username
        try:
            self.sender_profile = await sync_to_async(UserProfile.objects.get)(user=auth_user)
        except UserProfile.DoesNotExist:
            await self.close(code=4004)
            return

        self.room_name = self.scope['url_route']['kwargs']['room_name']
        self.room_group_name = f'chat_{self.room_name}'


        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()
        # Send a message to the user indicating that they are connected
        msg_data = json.dumps({'message': "You're connected to the server", 'username': "Server"})
        await self.send(text_data=msg_data)

        #Load last 50 messages from the database
        #Django's ORM (Object-Relational Mapping) is synchronous by nature, use Django's sync_to_async utility to run the synchronous code in a thread-safe manner.
        #sync_to_async is used to run synchronous code (like a database query) in an asynchronous context.
        #using list function ensures that the evaluation of the queryset happens inside a thread-safe environment.
        messages = await sync_to_async(list)(
            ChatMessage.objects.filter(room=self.room_name).select_related('sender__user').order_by('-timestamp')[:50]
        )
        for message in reversed(messages):
            await self.send(text_data=json.dumps({
                'message': message.content,
                'username': message.sender.user.username,
                'timestamp': message.timestamp.strftime('%Y-%m-%d %H:%M:%S'),
            }))


    async def disconnect(self, close_code):
        #Leave the group
        if not hasattr(self, 'room_group_name'):
            return
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            return
        message = data.get('message') if isinstance(data, dict) else None
        if not isinstance(message, str) or not message.strip():
            return
        # The sender is always the authenticated user, never a client-supplied name.
        username = self.username

        #Save message into the database
        save_message = await sync_to_async(ChatMessage.objects.create)(
            sender=self.sender_profile,
            room=self.room_name,
            content=message
        )

        #Broadcast message to the room group
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'chat_message',
                'message': message,
                'username': username,
                'timestamp': save_message.timestamp.strftime('%Y-%m-%d %H:%M:%S'),
                'channel_name': self.channel_name  #Optionally include the sender's channel_name, I'm gonna remove it later
            }
        )
    async def chat_message(self, event):
        message = event['message']
        username = event['username']
        timestamp = event['timestamp']
        channelname = event.get('channel_name')
        # Send the message to WebSocket
        if channelname != self.channel_name:
            await self.send(text_data=json.dumps({
                'message': message,
                'username': username,
                'timestamp': timestamp
            }))

from channels.db import database_sync_to_async
from django.core.cache import cache

# Here I'm using Django ORM with Redis Cache.(Django's caching framework)

from django.db.models import Q

from datetime import datetime

def get_current_time():
    now = datetime.now()
    return now.strftime("%Y-%m-%d %H:%M:%S")

@sync_to_async
def get_user_obj(username):
    return UserProfile.objects.get(user__username=username)
@sync_to_async
def get_blocked_friends(fr_block_list):
    return list(fr_block_list.blocked_friends.all())
@sync_to_async
def get_private_messages(receiver_obj, sender_obj):
    return list(PrivateMessageModel.objects.filter(
        Q(receiver=receiver_obj, sender=sender_obj) | Q(receiver=sender_obj, sender=receiver_obj)
    ).select_related('receiver', 'sender').order_by('-timestamp'))



@sync_to_async
def store_notifications(sender_obj, receiver_obj, timestamp):
    return Notifications.objects.create(
        user1=sender_obj,
        user2=receiver_obj,
        notify_at=timestamp
    )

@sync_to_async
def store_private_messages(sender_obj, receiver_obj, message, timestamp):
    if message:
        conversation, created = Conversation.objects.get_or_create(
            user1=sender_obj, user2=receiver_obj,
            defaults={'last_message_at': timestamp}
        )
        if not created:
            conversation.last_message_at = timestamp
            conversation.save()

        conversation_reverse, created_reverse = Conversation.objects.get_or_create(
            user1=receiver_obj, user2=sender_obj,
            defaults={'last_message_at': timestamp}
        )

        if not created_reverse:
            conversation_reverse.last_message_at = timestamp
            conversation_reverse.save()
        return PrivateMessageModel.objects.create(sender=sender_obj, receiver=receiver_obj, content=message)

@sync_to_async
def get_sender_username(msg):
    return msg.sender.user.username

@sync_to_async
def check_blockedList(blocker, blocked_user):
    blockedlist =  BlockedList.objects.filter(
        Q(blocker=blocker, blocked=blocked_user) | Q(blocker=blocked_user, blocked=blocker)).first()
    if blockedlist:
        return True
    return False
    # blockedlist = BlockedList.objects.filter(Q(blocker=blocker) & Q(blocked=blocked_user)).first()
    # beingblockedlist = BlockedList.objects.filter(Q(blocker=blocked_user) & Q(blocked=blocker)).first()
    # if blockedlist:
    #     return blockedlist
    # if beingblockedlist:
    #     return beingblockedlist
    # return None

class PrivateChat(AsyncWebsocketConsumer):
    async def connect(self):
        kwargs = self.scope['url_route']['kwargs']
        self.username = kwargs.get('room_name') or kwargs.get('accepter_name')
        auth_user = self.scope.get("user")
        if not self.username or not auth_user or not auth_user.is_authenticated or auth_user.username != self.username:
            await self.close(code=4001)
            return

        self.room_group_name = f"prv_chat_{self.username}_channel"

        # Join room group(every user has a group that contain one or multiple channel_namezzz)
        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.channel_layer.group_add("active_users", self.channel_name)
        await self.accept()
        self.counted = True
        await presence.connected(self.username)
        # Everyone (including this new socket) gets the current list.
        await self.broadcast_presence()

    async def broadcast_presence(self):
        await self.channel_layer.group_send(
            "active_users",
            {
                'type': 'status_update',
                'online_users': await presence.online_usernames(),
                'typeofmsg': "status_update"
            }
        )

    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(self.room_group_name, self.channel_name)
            await self.channel_layer.group_discard("active_users", self.channel_name)
        if getattr(self, 'counted', False):
            self.counted = False
            if await presence.disconnected(self.username):
                await self.broadcast_presence()

    async def receive(self, text_data):
        data = json.loads(text_data)
        sender = self.username
        receiver = data['receiver']
        message = data['message']
        typeofmsg = data['typeofmsg']
        timestamp = get_current_time()
        to_group_name = f"prv_chat_{receiver}_channel"

        sender_obj = await get_user_obj(username=sender)
        receiver_obj = await get_user_obj(username=receiver)
        is_blocked = await check_blockedList(sender_obj, receiver_obj)

        if typeofmsg == "friend_request" or typeofmsg == "invite_to_game":
            await self.channel_layer.group_send(
                to_group_name,
                {
                        'type': 'prv_message',
                        'message': message,
                        'sender': sender,
                        'receiver': receiver,
                        'timestamp': timestamp,
                        'typeofmsg': typeofmsg,
                })
            if typeofmsg == "friend_request":
                await store_notifications(sender_obj, receiver_obj, timestamp)

        elif typeofmsg == "message":
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                        'type': 'prv_message',
                        'message': message,
                        'sender': sender,
                        'receiver': receiver,
                        'timestamp': timestamp,
                        'typeofmsg': typeofmsg,
                }
            )
            if is_blocked == False:
                await store_private_messages(sender_obj, receiver_obj, message, timestamp)
                await self.channel_layer.group_send(
                    to_group_name,
                    {
                            'type': 'prv_message',
                            'message': message,
                            'sender': sender,
                            'receiver': receiver,
                            'timestamp': timestamp,
                            'typeofmsg': typeofmsg,
                    })

    async def prv_message(self, event):
        message = event['message']
        sender = event['sender']
        receiver = event['receiver']
        timestamp = event['timestamp']
        typeofmsg = event['typeofmsg']
        
        await self.send(text_data=json.dumps({
            'content': message,
            'senderName': sender,
            'receiverName': receiver,
            'timestamp': timestamp,
            'typeofmsg': typeofmsg,
        }))

    async def status_update(self, event):
        typeofmsg = event['typeofmsg']
        online_users = event['online_users']
        
        await self.send(text_data=json.dumps({
            'online_users': online_users,
            'typeofmsg': "status_update"
    }))
#================================================================================ End of idryab ================================================================================  