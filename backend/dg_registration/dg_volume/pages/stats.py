"""Player statistics.

The GameResult rows are the record of every match. A profile's counters (wins, loss,
streaks, level, score...) are derived from them: `apply_result` is the one rule that
turns a match into counter changes, used by the live game and by `rebuild_stats`.
"""
from django.db import transaction
from django.db.models import Q

from .models import GameResult, UserProfile

STAT_FIELDS = (
    'level', 'wins', 'loss', 'consecutive_wins', 'consecutive_los',
    'max_consecutive_wins', 'max_consecutive_los', 'achievements',
    'total_game', 'percent', 'score', 'score_table',
)
WIN_XP = 35
LOSS_XP = 12


def achievements_for(wins, level):
    """Badges earned beyond Rookie: First Win, then one for every two levels up to 14."""
    return (1 if wins >= 1 else 0) + min(max(level, 0) // 2, 7)


def empty_stats():
    stats = {field: 0 for field in STAT_FIELDS}
    stats['score_table'] = []
    return stats


def stats_of(profile):
    stats = {field: getattr(profile, field) for field in STAT_FIELDS}
    stats['score_table'] = list(profile.score_table or [])
    return stats


def apply_result(stats, won, my_score, their_score):
    """Return new stats after one match (`stats` is not changed)."""
    s = dict(stats, score_table=list(stats['score_table']))
    if won:
        s['wins'] += 1
        s['consecutive_wins'] += 1
        s['consecutive_los'] = 0
        s['score'] += my_score
        s['percent'] += WIN_XP
    else:
        s['loss'] += 1
        s['consecutive_los'] += 1
        s['consecutive_wins'] = 0
        s['score'] = max(0, s['score'] - (their_score + 1) // 2)
        s['percent'] += LOSS_XP
    if s['percent'] >= 100:
        s['percent'] = 7
        s['level'] += 1
    s['total_game'] += 1
    s['max_consecutive_wins'] = max(s['max_consecutive_wins'], s['consecutive_wins'])
    s['max_consecutive_los'] = max(s['max_consecutive_los'], s['consecutive_los'])
    s['achievements'] = achievements_for(s['wins'], s['level'])
    s['score_table'].append(s['score'])
    return s


def record_match(p1_name, p2_name, winner_name, p1_score, p2_score, p1_fit, p2_fit):
    """Save one finished match and both players' counters together, or nothing."""
    with transaction.atomic():
        profiles = {
            p.user.username: p
            for p in UserProfile.objects.select_for_update().select_related('user')
            .filter(user__username__in=[p1_name, p2_name])
        }
        player1, player2 = profiles[p1_name], profiles[p2_name]
        game = GameResult.objects.create(
            player1=p1_name, player2=p2_name, winner=winner_name,
            player1_score=p1_score, player2_score=p2_score,
            imagePlayer1=player1.profile_image, imagePlayer2=player2.profile_image,
            player1_fit=p1_fit, player2_fit=p2_fit,
        )
        for profile, mine, theirs in ((player1, p1_score, p2_score), (player2, p2_score, p1_score)):
            profile.games.add(game)
            new = apply_result(stats_of(profile), profile.user.username == winner_name, mine, theirs)
            UserProfile.objects.filter(pk=profile.pk).update(**new)
        return game


def rebuild(profile):
    """Recompute a profile's counters by replaying its matches oldest first."""
    name = profile.user.username
    stats = empty_stats()
    games = GameResult.objects.filter(Q(player1=name) | Q(player2=name)).order_by('created_at', 'id')
    for g in games:
        mine, theirs = (g.player1_score, g.player2_score) if g.player1 == name else (g.player2_score, g.player1_score)
        stats = apply_result(stats, g.winner == name, mine, theirs)
    UserProfile.objects.filter(pk=profile.pk).update(**stats)
    return stats


def rename_in_history(old, new):
    """Keep match history attached to a player after a username change."""
    GameResult.objects.filter(player1=old).update(player1=new)
    GameResult.objects.filter(player2=old).update(player2=new)
    GameResult.objects.filter(winner=old).update(winner=new)
