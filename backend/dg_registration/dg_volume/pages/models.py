from django.db import models
from django.contrib.auth.models import User
from django.contrib.auth.models import AbstractUser
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from django.core.exceptions import ValidationError
import random
import secrets
import string


# -----------------------------> Game start
import json
from django.core.serializers.json import DjangoJSONEncoder

class GameResult(models.Model):
    player1 = models.CharField(max_length=50, default='user1')
    player2 = models.CharField(max_length=50, default='user2')
    imagePlayer1 = models.ImageField(upload_to='game_images/', default='game_images/default_game_image.jpg', null=True, blank=True)
    imagePlayer2 = models.ImageField(upload_to='game_images/', default='game_images/default_game_image.jpg', null=True, blank=True)
    winner = models.CharField(max_length=50, default='root')
    player1_score = models.IntegerField()
    player2_score = models.IntegerField()
    player1_fit = models.IntegerField()
    player2_fit = models.IntegerField()
    # Each player's Elo rating after this match, and how much it moved (see pages.stats).
    player1_rating = models.IntegerField(null=True, blank=True)
    player2_rating = models.IntegerField(null=True, blank=True)
    player1_delta = models.IntegerField(null=True, blank=True)
    player2_delta = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Game {self.id}: ({self.player1_score}-{self.player2_score})"

class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    
    level = models.IntegerField(default=0)
    wins = models.IntegerField(default=0)
    loss = models.IntegerField(default=0)
    consecutive_wins = models.IntegerField(default=0)
    consecutive_los = models.IntegerField(default=0)
    max_consecutive_wins = models.IntegerField(default=0)
    max_consecutive_los = models.IntegerField(default=0)
    achievements = models.IntegerField(default=0)
    total_game = models.IntegerField(default=0)
    percent = models.IntegerField(default=0.0)
    score = models.IntegerField(default=1000)   # Elo rating, see pages.stats

    score_table = models.JSONField(default=list, encoder=DjangoJSONEncoder)
    games = models.ManyToManyField(GameResult, related_name='games')

    is_online = models.BooleanField(default=False)
    profile_image = models.ImageField(upload_to='profile_images/', default='profile_images/default_profile_image.jpg', null=True, blank=True)
    friends = models.ManyToManyField(User, related_name='friends', blank=True)
    blocked_friends = models.ManyToManyField(User, related_name='blocked_friends', blank=True)
    is_deleted = models.BooleanField(default=False)
    deleted_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.user.username} Profile"

    #     def get_scores(self):
    #     """Return the scores as a list."""
    #     return json.loads(self.scores)

    def add_score(self, new_score):
        """Add a new score to the list of scores."""
        current_scores = self.get_scores()
        current_scores.append(new_score)
        self.scores = json.dumps(current_scores)
        self.save()
# -----------------------------> Game end

class VerificationCode(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    code = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    used = models.BooleanField(default=False)
    attempts = models.PositiveSmallIntegerField(default=0)

    @staticmethod
    def generate_code():
        return ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))

@receiver(post_save, sender=User)
def create_or_update_user_profile(sender, instance, created, **kwargs):
    if created:
        UserProfile.objects.create(user=instance)
    instance.profile.save()

@receiver(pre_save, sender=User)
def check_unique_email(sender, instance, **kwargs):
    if User.objects.filter(email=instance.email).exclude(pk=instance.pk).exists():
        raise ValidationError("Email already exists.")


#-----------------------------idryab---------------------------------------------
class FriendRequestModel(models.Model):
    requester = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='sent_request')
    accepter = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='received_request', null=True, blank=True)
    status = models.CharField(max_length=10)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.requester.username

class ChatMessage(models.Model):
    sender = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='received_messages', null=True, blank=True)
    room = models.CharField(max_length=255, null=True, blank=True)  # for group chat or room-based chat
    content = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.sender.username}: {self.content[:20]}'

class Chatgroups(models.Model):
    name = models.CharField(max_length=50)
    message = models.ForeignKey(ChatMessage, on_delete=models.CASCADE, related_name="g_message")


    def __str__(self):
        return f'{self.message.sender}'

class PrivateMessageModel(models.Model):
    sender = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='sent_prv_messages')
    receiver = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='received_prv_messages', null=True, blank=True)
    content = models.TextField()
    read_at = models.DateTimeField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    def mark_as_read(self):
        self.read_at = models.DateTimeField(auto_now=True)
        self.save()

    def is_read(self):
        return self.read_at is not None

    def __str__(self):
        return f'{self.sender.user.username}: {self.content[:30]}'

class Conversation(models.Model):
    user1 = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="user1_conversations")
    user2 = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="user2_conversations")
    last_message_at = models.DateTimeField()

    class Meta:
        unique_together = ('user1', 'user2')  # Ensure that each pair is unique

    def __str__(self):
        # return f"Conversation between {self.user1__username} and {self.user2__username}"
        return "Conversation between"

class Notifications(models.Model):
    user1 = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="user1_notifications")
    user2 = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="user2_notifications")
    notify_at = models.DateTimeField()

    class Meta:
        unique_together = ('user1', 'user2')  # Ensure that each pair is unique

    def __str__(self):
        # return "Conversation between"
        return f"Notification between {self.user1.user.username} and {self.user2.user.username}"

class BlockedList(models.Model):
    blocker = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="user1_block")
    blocked = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="user2_block")
    blocked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('blocker', 'blocked')  # Ensure that each pair is unique


    def __str__(self):
        return f"{self.blocker.user.username} blocked {self.blocked.user.username}"
#-----------------------------End of idryab---------------------------------------------

class Tournament(models.Model):
    """A finished local (one keyboard) tournament, kept for the player who hosted it.

    The eight names are typed in by the host, not accounts, so tournaments never touch
    anyone's rating or stats. See pages.tournaments for the bracket layout.
    """
    host = models.ForeignKey(User, on_delete=models.CASCADE, related_name='tournaments')
    goal = models.IntegerField()
    players = models.JSONField(default=list)     # 8 names, in bracket order
    matches = models.JSONField(default=list)     # 7 x {a, b, winner: "a"|"b", score: [a, b]}
    champion = models.CharField(max_length=15)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return f"Tournament {self.id} won by {self.champion}"
