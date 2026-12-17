from django.shortcuts import render
from django.contrib.auth.models import User
from rest_framework import generics
from .serializers import UserSerializer, UserProfileSerializer
from rest_framework.permissions import AllowAny, IsAuthenticated
from .models import UserProfile, PrivateMessageModel, Conversation, Notifications, VerificationCode, GameResult, BlockedList, Tournament
from .serializers import UserProfileSerializer, GameResultSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import NotFound
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from datetime import timedelta
from django.contrib.auth import get_user_model, authenticate
import secrets
import requests
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from .auth_cookies import login_response, clear_auth_cookies, REFRESH_COOKIE
from django.http import JsonResponse
from dotenv import load_dotenv
import os

load_dotenv()


#-------------------------------------------idryab----------------------------------------------
from django.shortcuts import get_object_or_404
from rest_framework.pagination import PageNumberPagination
from asgiref.sync import sync_to_async
from django.db.models import Case, IntegerField, Q, When
from django.db.models.functions import Length
from .google_auth import GoogleAuthError, user_for_google, verify_id_token
from .tournaments import Invalid, as_dict as tournament_dict, clean_tournament
from .stats import PLACEMENT_GAMES, is_ranked, ranked_profiles, rename_in_history, summary as stats_summary
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import transaction
import re

USERNAME_RE = re.compile(r'[A-Za-z0-9_-]{3,15}')
from .serializers import MessageSerializer, ConversationSerializer

#=======Today===============
class SearchFriends(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_queryset(self):
        query = (self.kwargs.get('friendUsername') or '').strip()
        user_profile = UserProfile.objects.get(user=self.request.user)
        matched_friends = user_profile.friends.filter(username__icontains=query)
        return UserProfile.objects.filter(user__in=matched_friends)


class MessagePagination(PageNumberPagination):
    page_size = 14  # Default number of messages per page
    page_size_query_param = 'page_size'  # Allow clients to set the page size
    max_page_size = 100  # Limit the maximum page size


class LoadMessagesView(APIView):
    permission_classes = [IsAuthenticated]
    pagination_class = MessagePagination

    def get(self, request):
        # One side of the conversation is always the authenticated user, so
        # nobody can read a conversation they are not part of.
        username2 = request.query_params.get('user2')

        if not username2:
            return Response({'error': 'user2 username is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            user1_profile = UserProfile.objects.get(user=request.user)
            user2_profile = UserProfile.objects.get(user__username=username2)
        except UserProfile.DoesNotExist:
            return Response({'error': 'One or both users not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Filter messages
        messages = PrivateMessageModel.objects.filter(
            (Q(receiver=user1_profile) & Q(sender=user2_profile)) |
            (Q(receiver=user2_profile) & Q(sender=user1_profile))
        ).order_by('-timestamp')

        paginator = self.pagination_class()
        # paginated_messages = paginator.paginate_queryset(messages, request)

        try:
            paginated_messages = paginator.paginate_queryset(messages, request)
        except Exception:
            # Handle out-of-bounds page request
            return Response({'messages': []}, status=status.HTTP_200_OK)

        if not paginated_messages:  # Check if there are no messages
            return Response({'messages': []}, status=status.HTTP_200_OK)

        serializer = MessageSerializer(paginated_messages, many=True)
        return paginator.get_paginated_response(serializer.data)


# class WhoTalkedWith(generics.ListAPIView):
#     permission_classes = [AllowAny]
#     serializer_class = UserSerializer

#     def get_queryset(self):
#         user_profile = UserProfile.objects.get(user=self.request.user)
#         talked_with = PrivateMessageModel.objects.filter(
#             Q(sender=user_profile) | Q(receiver=user_profile)
#         ).values_list('sender', 'receiver')

#         talked_with_user_ids = set()
#         for sender_id, receiver_id in talked_with:
#             if sender_id != user_profile.id:
#                 talked_with_user_ids.add(sender_id)
#             if receiver_id != user_profile.id:
#                 talked_with_user_ids.add(receiver_id)
#         return user_profile.friends.filter(id__in=talked_with_user_ids)


class allFriendzzzz(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_queryset(self):
        user_profile = UserProfile.objects.get(user=self.request.user)

        friends = list(user_profile.friends.all())
        friends_list = []
        for friend in friends:
            friend_profile = UserProfile.objects.get(user=friend)
            friends_list.append(friend_profile)
        return friends_list

class Friendzzzz(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_queryset(self):
        user_profile = UserProfile.objects.get(user__username=self.request.user)
        conversations = Conversation.objects.filter(
            Q(user1=user_profile) | Q(user2=user_profile)
        ).order_by('-last_message_at')

        friends = list()
        for conversation in conversations:
            if conversation.user1 == user_profile:
                friend = conversation.user2
            else:
                friend = conversation.user1
            friends.append(friend)
        return list(dict.fromkeys(friends))

class Notificationzzzz(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_queryset(self):
        user_profile = UserProfile.objects.get(user__username=self.request.user)
        notifs = Notifications.objects.filter(Q(user2=user_profile)).order_by('-notify_at')

        friends = list()
        for notif in notifs:
            if notif.user1 == user_profile:
                friend = notif.user2
            else:
                friend = notif.user1
            friends.append(friend)
        return list(dict.fromkeys(friends))

def check_blockedList(blocker_profile, blocked_profile):
    return BlockedList.objects.filter(
        Q(blocker=blocker_profile, blocked=blocked_profile)
        | Q(blocker=blocked_profile, blocked=blocker_profile)
    ).first()

class BlockFriend(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        friend_username = kwargs.get('username')
        try:
            friend = User.objects.get(username=friend_username)
        except User.DoesNotExist:
            return Response({"error": "User does not exist."}, status=status.HTTP_404_NOT_FOUND)

        if request.user == friend:
            return Response({"error": "You cannot block yourself."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            blocker = UserProfile.objects.get(user=request.user)
            blocked_user = UserProfile.objects.get(user=friend)
            BlockedList.objects.get_or_create(blocker=blocker, blocked=blocked_user)
            return Response({'success': f'{blocked_user.user.username} has been blocked.'}, status=status.HTTP_200_OK)
        except UserProfile.DoesNotExist:
            return Response({'error': 'User not found'}, status=404)

class UnBlockFriend(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        friend_username = kwargs.get('username')
        try:
            friend = User.objects.get(username=friend_username)
        except User.DoesNotExist:
            return Response({"error": "User does not exist."}, status=status.HTTP_404_NOT_FOUND)

        try:
            blocker = UserProfile.objects.get(user=request.user)
            blocked_user = UserProfile.objects.get(user=friend)
            BlockedList.objects.filter(blocker=blocker, blocked=blocked_user).delete()
            return Response({'success': f'{blocked_user.user.username} has been Unblocked.'}, status=status.HTTP_200_OK)
        except UserProfile.DoesNotExist:
            return Response({'error': 'You have not blocked this user'}, status=404)


class CheckBlockedList(APIView):
    permission_classes = [AllowAny]

    def get(self, request, *args, **kwargs):
        blocker_username = kwargs.get('blocker_username')
        blocked_username = kwargs.get('blocked_username')
        try:
            blocker_user = User.objects.get(username=blocker_username)
            blocked_target = User.objects.get(username=blocked_username)
            blocker = UserProfile.objects.get(user=blocker_user)
            blocked_user = UserProfile.objects.get(user=blocked_target)
        except (User.DoesNotExist, UserProfile.DoesNotExist):
            return Response({"error": "One or both users do not exist."}, status=status.HTTP_404_NOT_FOUND)

        block_status = check_blockedList(blocker, blocked_user)
        if block_status:
            return Response({"status": "Blocked", "details": str(block_status)}, status=status.HTTP_200_OK)
        return Response({"status": "Not Blocked"}, status=status.HTTP_200_OK)

# def GetAllBlockedMembers(blocker):
#     blockedlist = BlockedList.objects.filter(Q(blocker=blocker) | Q(blocked=blocker))
#     # blockedlist = BlockedList.objects.filter(Q(user1=blocker) | Q(user2=blocked_user)).first()

class GetBlockList(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        blocker = UserProfile.objects.get(user=request.user)

        # block_status = GetAllBlockedMembers(blocker)
        blockedlist = BlockedList.objects.filter(Q(blocker=blocker))
        blocked_data = []
        if blockedlist.exists():
            blocked_data = [blocked.blocked.user.username for blocked in blockedlist]
            return JsonResponse({"blocked_users": blocked_data})
        return JsonResponse({"blocked_users": blocked_data}, status=200)
        # return Response({"status": "Not Blocked"}, status=status.HTTP_200_OK)

def check_friend_req(requester, accepter):
    notification = Notifications.objects.filter(
        (Q(user1=requester, user2=accepter) | Q(user1=accepter, user2=requester))
    ).first()
    return notification


class FriendReqState(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        friend_username = kwargs.get('username')
        try:
            friend = User.objects.get(username=friend_username)
        except User.DoesNotExist:
            return Response({"error": "User does not exist."}, status=status.HTTP_404_NOT_FOUND)
        user_profile = UserProfile.objects.get(user=request.user)
        for existing_friend in user_profile.friends.all():
            if existing_friend.username == friend_username:
                return Response({"FriendReqState": "Accepted"}, status=status.HTTP_200_OK)
        friend_profile = UserProfile.objects.get(user=friend)
        notification = check_friend_req(user_profile, friend_profile)
        if notification:
            return Response({"FriendReqState": "Pending"}, status=status.HTTP_200_OK)
        return Response({"FriendReqState": "Default"}, status=status.HTTP_200_OK)

class RejectFriend(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        friend_username = kwargs.get('username')
        try:
            friend = User.objects.get(username=friend_username)
        except User.DoesNotExist:
            return Response({"error": "User does not exist."}, status=status.HTTP_404_NOT_FOUND)

        user_profile = UserProfile.objects.get(user=request.user)
        friend_profile = UserProfile.objects.get(user=friend)
        notification = check_friend_req(friend_profile, user_profile)
        if notification:
            notification.delete()
            return Response({"success": "success"}, status=status.HTTP_200_OK)
        return Response({"error": "fail"}, status=status.HTTP_200_OK)
#------------------------ End of idryab--------------------------------------------------------------------

class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        # Récupérer le profil de l'utilisateur actuel
        try:
            profile = UserProfile.objects.get(user=request.user)
        except UserProfile.DoesNotExist:
            raise NotFound("User profile not found.")

        # Sérialiser et renvoyer le profil
        serializer = UserProfileSerializer(profile)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, *args, **kwargs):
        # Récupérer le profil de l'utilisateur
        try:
            profile = UserProfile.objects.get(user=request.user)
        except UserProfile.DoesNotExist:
            raise NotFound("User profile not found.")
        
        # Online status is set by the server from open sockets (see presence.py),
        # never by the client.

        # Sérialiser et renvoyer le profil mis à jour
        serializer = UserProfileSerializer(profile)
        return Response(serializer.data, status=status.HTTP_200_OK)

#------------------------------------------------------------------------#

class CreateUserView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [AllowAny]

#------------------------------------------------------------------------#



class AddFriendView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        friend_username = kwargs.get('username')
        try:
            friend = User.objects.get(username=friend_username)
        except User.DoesNotExist:
            return Response({"error": "User does not exist."}, status=status.HTTP_404_NOT_FOUND)

        if request.user == friend:
            return Response({"error": "You cannot add yourself as a friend."}, status=status.HTTP_400_BAD_REQUEST)

        user_profile = UserProfile.objects.get(user=request.user)
        friend_profile = UserProfile.objects.get(user=friend)

        user_profile.friends.add(friend)
        friend_profile.friends.add(request.user)
        notification = check_friend_req(friend_profile, user_profile)
        if notification:
            notification.delete()
        return Response({"success": "Friend added."}, status=status.HTTP_200_OK)

class ListFriendsView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserSerializer

    def get_queryset(self):
        user_profile = UserProfile.objects.get(user=self.request.user)
        return user_profile.friends.all()

class RemoveFriendView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        friend_username = kwargs.get('username')
        try:
            friend = User.objects.get(username=friend_username)
        except User.DoesNotExist:
            return Response({"error": "User does not exist."}, status=status.HTTP_404_NOT_FOUND)

        if request.user == friend:
            return Response({"error": "You cannot remove yourself as a friend."}, status=status.HTTP_400_BAD_REQUEST)

        user_profile = UserProfile.objects.get(user=request.user)
        friend_profile = UserProfile.objects.get(user=friend)

        user_profile.friends.remove(friend)
        friend_profile.friends.remove(request.user)

        return Response({"success": "Friend removed."}, status=status.HTTP_200_OK)

class FriendProfileView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = UserProfileSerializer

    def get_object(self):
        username = self.kwargs.get('username')
        try:
            user = User.objects.get(username=username)
            profile = UserProfile.objects.get(user=user)
        except (User.DoesNotExist, UserProfile.DoesNotExist):
            raise NotFound("User profile not found.")
        return profile

#------------------------------------------------------------------------#

class LogoutView(APIView):
    # Works even with an expired access token: it only needs the refresh cookie.
    permission_classes = [AllowAny]

    def post(self, request):
        if request.user and request.user.is_authenticated:
            UserProfile.objects.filter(user=request.user).update(is_online=False)
        raw = request.COOKIES.get(REFRESH_COOKIE)
        if raw:
            try:
                RefreshToken(raw).blacklist()
            except TokenError:
                pass  # already expired or blacklisted
        return clear_auth_cookies(Response({"success": "Logged out successfully."}, status=status.HTTP_200_OK))

#------------------------------------------------------------------------#

AVATAR_MAX_BYTES = 2 * 1024 * 1024
AVATAR_FORMATS = {'JPEG', 'PNG', 'WEBP', 'GIF'}


def avatar_problem(upload):
    """Why an uploaded avatar is refused, or None when it is a real, small enough image."""
    if upload.size > AVATAR_MAX_BYTES:
        return "Pictures can be up to 2 MB."
    try:
        from PIL import Image
        with Image.open(upload) as img:
            img.verify()
            fmt = img.format
    except Exception:
        return "That file isn't an image we can use."
    finally:
        upload.seek(0)
    if fmt not in AVATAR_FORMATS:
        return "Use a JPEG, PNG, WebP or GIF picture."
    return None


def password_problem(user, password):
    """Destructive actions ask for the password (accounts that have one)."""
    if user.has_usable_password() and not user.check_password(password or ''):
        return Response({"error": "Your password is incorrect."}, status=status.HTTP_400_BAD_REQUEST)
    return None


class UserSettingsView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser)

    def put(self, request):
        user = request.user
        data = request.data

        username = (data.get('username') or '').strip()
        email = (data.get('email') or '').strip()
        password = data.get('password') or ''
        new_password = data.get('new_password') or ''
        profile_image = data.get('profile_image')

        def bad(message):
            return Response({"error": message}, status=status.HTTP_400_BAD_REQUEST)

        old_username = user.username
        if username and username != old_username:
            if not USERNAME_RE.fullmatch(username):
                return bad("Usernames are 3-15 letters, digits, - or _.")
            if User.objects.filter(username__iexact=username).exclude(pk=user.pk).exists():
                return bad("That username is taken.")
            user.username = username

        if new_password:
            # Accounts made with Google have no password yet and may set one.
            if user.has_usable_password() and not user.check_password(password):
                return bad("Current password is incorrect.")
            try:
                validate_password(new_password, user)
            except DjangoValidationError as e:
                return bad(" ".join(e.messages))
            user.set_password(new_password)

        if profile_image:
            problem = avatar_problem(profile_image)
            if problem:
                return bad(problem)
            user.profile.profile_image = profile_image

        if email and email.lower() != (user.email or '').lower():
            try:
                validate_email(email)
            except DjangoValidationError:
                return bad("Enter a valid email address.")
            # Sign-in codes go to this address, so changing it needs the password.
            if user.has_usable_password() and not user.check_password(password):
                return bad("Enter your current password to change your email.")
            if User.objects.filter(email__iexact=email).exclude(pk=user.pk).exists():
                return bad("That email is already used by another account.")
            user.email = email

        with transaction.atomic():
            user.save()
            user.profile.save()
            if user.username != old_username:
                rename_in_history(old_username, user.username)

        return Response({"success": "Profile updated successfully"}, status=status.HTTP_200_OK)

#------------------------------------------------------------------------#

class PlayerSearchView(APIView):
    """Players whose name contains ?q= (best matches first, at most 8), for the search box."""
    permission_classes = [IsAuthenticated]
    LIMIT = 8

    def get(self, request):
        q = (request.GET.get('q') or '').strip()
        if not q:
            return Response({"results": []})
        q = q[:30]
        profiles = (
            UserProfile.objects.select_related('user')
            .filter(user__username__icontains=q, user__is_active=True, is_deleted=False)
            .annotate(
                rank=Case(
                    When(user__username__iexact=q, then=0),
                    When(user__username__istartswith=q, then=1),
                    default=2, output_field=IntegerField(),
                ),
                name_len=Length('user__username'),
            )
            .order_by('rank', 'name_len', 'user__username')[:self.LIMIT]
        )
        return Response({"results": [
            {
                "username": p.user.username,
                "image": p.profile_image.name if p.profile_image else None,
                "level": p.level,
                "is_online": p.is_online,
            }
            for p in profiles
        ]})

#------------------------------------------------------------------------#

class PlayerStatsView(APIView):
    """Stats page data for ?username= (default: you), computed from match history."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        username = request.GET.get('username') or request.user.username
        if not User.objects.filter(username=username).exists():
            return Response({"error": "No such player."}, status=status.HTTP_404_NOT_FOUND)
        return Response(stats_summary(username))

#------------------------------------------------------------------------#

class GameResultView(APIView):
    """Match history of `username`, newest first, a page at a time.

    ?username=  whose history (required)
    ?vs=        only matches against this player (head-to-head)
    ?page=, ?page_size=  (default 10, at most 50)
    Returns {results, page, pages, total, wins, losses}; wins/losses count for `username`
    over all matching games, not only this page.
    """
    permission_classes = [IsAuthenticated]
    PAGE_SIZE = 10
    MAX_PAGE_SIZE = 50

    @staticmethod
    def _int(value, default, low, high):
        try:
            return max(low, min(high, int(value)))
        except (TypeError, ValueError):
            return default

    def get(self, request):
        username = request.GET.get('username')
        if not username:
            return Response({"error": "Username is required"}, status=status.HTTP_400_BAD_REQUEST)

        games = GameResult.objects.filter(Q(player1=username) | Q(player2=username))
        vs = request.GET.get('vs')
        if vs:
            games = games.filter(Q(player1=vs) | Q(player2=vs))
        games = games.order_by('-created_at', '-id')

        total = games.count()
        wins = games.filter(winner=username).count()
        size = self._int(request.GET.get('page_size'), self.PAGE_SIZE, 1, self.MAX_PAGE_SIZE)
        pages = max(1, -(-total // size))
        page = self._int(request.GET.get('page'), 1, 1, pages)
        start = (page - 1) * size

        return Response({
            "results": GameResultSerializer(games[start:start + size], many=True).data,
            "page": page,
            "pages": pages,
            "total": total,
            "wins": wins,
            "losses": total - wins,
        }, status=status.HTTP_200_OK)



def leaderboard_rows(profiles):
    rows, rank, prev = [], 0, None
    for i, p in enumerate(profiles):
        ranked = is_ranked(p.total_game)
        if ranked and p.score != prev:
            rank, prev = i + 1, p.score      # players on the same rating share a rank
        rows.append({
            'username': p.user.username,
            'profile_image': p.profile_image.url if p.profile_image else None,
            'level': p.level,
            'rating': p.score,
            'wins': p.wins,
            'loss': p.loss,
            'games': p.total_game,
            'ranked': ranked,
            'rank': rank if ranked else None,
            'placement_left': max(0, PLACEMENT_GAMES - p.total_game),
        })
    return rows


class LeaderboardView(APIView):
    # Signed-in players only, and only what the table shows: no friend or block lists.
    # Ranked players come first, by rating; players still in placement follow.
    permission_classes = [IsAuthenticated]

    def get(self, request):
        ranked = ranked_profiles().filter(total_game__gte=PLACEMENT_GAMES)
        placing = ranked_profiles().filter(total_game__lt=PLACEMENT_GAMES).order_by('-total_game', 'user__username')
        return Response(leaderboard_rows(ranked) + leaderboard_rows(placing))


class LeaderboardTopView(APIView):
    # The home page's podium preview: open to visitors, so it lists only ranked players
    # and nothing beyond the podium.
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response(leaderboard_rows(ranked_profiles().filter(total_game__gte=PLACEMENT_GAMES)[:3]))

#------------------------------------------------------------------------#

class AnonymizeDataView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        user = request.user
        refused = password_problem(user, request.data.get('password'))
        if refused:
            return refused

        profile = UserProfile.objects.get(user=user)
        old_username = user.username
        profile.profile_image = 'profile_images/default_profile_image.jpg'
        profile.save()

        user.username = f'anonymized_{user.id}'
        user.email = f'anonymized_{user.id}@example.com'
        user.set_unusable_password()
        with transaction.atomic():
            user.save()
            rename_in_history(old_username, user.username)
            # Tournament brackets hold names the player typed (often their own); drop them.
            Tournament.objects.filter(host=user).delete()

        return clear_auth_cookies(Response({'message': 'Your data has been anonymized.'}, status=200))

#------------------------------------------------------------------------#


class UserInfoView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        data = {
            'username': user.username,
            'email': user.email,
            'has_password': user.has_usable_password(),
            'date_joined': user.date_joined,
        }
        return Response(data)


class ExportDataView(APIView):
    """Everything stored about you, as a JSON download (GDPR access/portability)."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        profile = user.profile
        name = user.username
        games = GameResult.objects.filter(Q(player1=name) | Q(player2=name)).order_by('created_at', 'id')
        messages = PrivateMessageModel.objects.filter(sender=profile).select_related('receiver__user').order_by('timestamp')
        data = {
            'exported_at': timezone.now(),
            'account': {
                'username': name,
                'email': user.email,
                'date_joined': user.date_joined,
                'last_login': user.last_login,
                'has_password': user.has_usable_password(),
            },
            'profile': {
                'level': profile.level, 'xp_percent': profile.percent, 'rating': profile.score,
                'wins': profile.wins, 'losses': profile.loss, 'games': profile.total_game,
                'profile_image': profile.profile_image.name if profile.profile_image else None,
            },
            'friends': sorted(profile.friends.values_list('username', flat=True)),
            'blocked': sorted(BlockedList.objects.filter(blocker=profile).values_list('blocked__user__username', flat=True)),
            'matches': [
                {'date': g.created_at, 'player1': g.player1, 'player2': g.player2, 'winner': g.winner,
                 'score': f"{g.player1_score}-{g.player2_score}",
                 'rating_change': g.player1_delta if g.player1 == name else g.player2_delta}
                for g in games
            ],
            'messages_sent': [
                {'to': m.receiver.user.username if m.receiver else None, 'at': m.timestamp, 'text': m.content}
                for m in messages
            ],
            'tournaments_hosted': [tournament_dict(t) for t in Tournament.objects.filter(host=user)],
        }
        response = Response(data)
        response['Content-Disposition'] = f'attachment; filename="ping-pong-data-{name}.json"'
        return response


class DeleteUserView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request):
        """Deletes the account and its data right away. This cannot be undone."""
        user = request.user
        refused = password_problem(user, request.data.get('password'))
        if refused:
            return refused
        with transaction.atomic():
            user.profile.delete()
            user.delete()
        return clear_auth_cookies(Response({"message": "Your account has been deleted."}, status=200))


class PermanentDeleteAccountView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Marks the account for deletion; signing in again within 30 days can restore it."""
        refused = password_problem(request.user, request.data.get('password'))
        if refused:
            return refused
        profile = UserProfile.objects.get(user=request.user)

        profile.is_deleted = True 
        profile.deleted_at = timezone.now()
        profile.save()
        
        return Response({'message': 'Your account has been marked for deletion. You can restore it within 30 days.'}, status=status.HTTP_200_OK)



class RestoreAccountView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        profile = UserProfile.objects.get(user=request.user)


        if not profile.is_deleted:
            return Response({'error': 'Your account is not marked for deletion.'}, status=status.HTTP_400_BAD_REQUEST)

        if timezone.now() - profile.deleted_at > timedelta(days=30):
            return Response({'error': 'The restoration period has expired.'}, status=status.HTTP_400_BAD_REQUEST)

        profile.is_deleted = False
        profile.deleted_at = None
        profile.save()

        return Response({'message': 'Your account has been restored.'}, status=status.HTTP_200_OK)


class UserIsDeletedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        return Response({'is_deleted': user.profile.is_deleted})


# @shared_task
# def delete_old_accounts():
#     retention_period = timedelta(days=30)
#     threshold_date = timezone.now() - retention_period
#     User.objects.filter(is_deleted=True, deleted_at__lt=threshold_date).delete()

from rest_framework.throttling import SimpleRateThrottle


class _UsernameThrottle(SimpleRateThrottle):
    """Limits attempts against one account, whichever IP they come from."""
    def get_cache_key(self, request, view):
        username = str(request.data.get('username') or '').strip().lower()
        if not username:
            return None
        return self.cache_format % {'scope': self.scope, 'ident': username}


class _IPThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        return self.cache_format % {'scope': self.scope, 'ident': self.get_ident(request)}


class LoginIPThrottle(_IPThrottle):
    scope = 'login_ip'


class LoginUserThrottle(_UsernameThrottle):
    scope = 'login_user'


class VerifyIPThrottle(_IPThrottle):
    scope = 'verify_ip'


class VerifyUserThrottle(_UsernameThrottle):
    scope = 'verify_user'


CODE_TTL = timedelta(minutes=5)
CODE_MAX_ATTEMPTS = 5


class PasswordLoginView(APIView):
    """Step 1 of login: check the password, then email a one-time code.

    No tokens are issued here; they come from VerifyCodeView once the code
    is confirmed, so knowing the password alone is not enough to sign in.
    """
    permission_classes = [AllowAny]
    throttle_classes = [LoginIPThrottle, LoginUserThrottle]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(request, username=username, password=password)
        if user is None:
            return Response({"detail": "No active account found with the given credentials"},
                            status=status.HTTP_401_UNAUTHORIZED)

        # Only the newest code is valid: retire any earlier ones.
        VerificationCode.objects.filter(user=user, used=False).update(used=True)
        code = VerificationCode.generate_code()
        VerificationCode.objects.create(user=user, code=code)

        send_mail(
            'Your verification code',
            f'Your verification code is: {code}',
            settings.EMAIL_HOST_USER or 'noreply@example.com',
            [user.email],
            fail_silently=False,
        )

        payload = {"two_factor_required": True}
        if settings.DEBUG and settings.EMAIL_BACKEND == 'django.core.mail.backends.console.EmailBackend':
            payload["dev_code"] = code
        return Response(payload, status=200)

#------------------------------------------------------------------------#

class VerifyCodeView(APIView):
    """Step 2 of login: exchange a valid one-time code for JWT tokens."""
    permission_classes = [AllowAny]
    throttle_classes = [VerifyIPThrottle, VerifyUserThrottle]

    def post(self, request):
        username = request.data.get('username')
        code = (request.data.get('code') or '').strip().upper()
        invalid = Response({"error": "Invalid or expired code"}, status=400)

        user = User.objects.filter(username=username, is_active=True).first()
        if user is None or not code:
            return invalid

        pending = VerificationCode.objects.filter(
            user=user,
            used=False,
            created_at__gte=timezone.now() - CODE_TTL,
        ).order_by('-created_at').first()
        if pending is None:
            return invalid

        if not secrets.compare_digest(pending.code, code):
            pending.attempts += 1
            if pending.attempts >= CODE_MAX_ATTEMPTS:
                pending.used = True
            pending.save(update_fields=['attempts', 'used'])
            return invalid

        pending.used = True
        pending.save(update_fields=['used'])
        return login_response(user)


class GoogleLoginView(APIView):
    """Sign in with the ID token from the Google button (no 2FA step: Google is the check)."""
    permission_classes = [AllowAny]
    throttle_classes = [LoginIPThrottle]

    def post(self, request):
        try:
            claims = verify_id_token(request.data.get('id_token'))
            user, _created = user_for_google(claims)
        except GoogleAuthError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
        if not user.is_active:
            return Response({'error': 'This account is disabled.'}, status=status.HTTP_403_FORBIDDEN)
        return login_response(user)


class TournamentsView(APIView):
    """The signed-in player's finished tournaments (newest first), and saving a new one."""
    permission_classes = [IsAuthenticated]
    LIMIT = 10

    def get(self, request):
        rows = Tournament.objects.filter(host=request.user)[:self.LIMIT]
        return Response({
            'total': Tournament.objects.filter(host=request.user).count(),
            'results': [tournament_dict(t) for t in rows],
        })

    def post(self, request):
        try:
            goal, players, matches, champion = clean_tournament(request.data)
        except Invalid as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
        t = Tournament.objects.create(host=request.user, goal=goal, players=players,
                                      matches=matches, champion=champion)
        return Response(tournament_dict(t), status=status.HTTP_201_CREATED)
