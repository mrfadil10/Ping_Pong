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


def summary(username, timeline_size=60, form_size=10, rivals_size=5):
    """Everything the Stats page shows for one player, computed from their matches."""
    games = list(
        GameResult.objects.filter(Q(player1=username) | Q(player2=username)).order_by('created_at', 'id')
    )
    stats = empty_stats()
    timeline, rivals = [], {}
    points_for = points_against = 0
    best_streak = streak = 0
    for g in games:
        is_p1 = g.player1 == username
        mine, theirs = (g.player1_score, g.player2_score) if is_p1 else (g.player2_score, g.player1_score)
        opponent = g.player2 if is_p1 else g.player1
        won = g.winner == username
        stats = apply_result(stats, won, mine, theirs)
        points_for += mine
        points_against += theirs
        streak = streak + 1 if won else 0
        best_streak = max(best_streak, streak)
        r = rivals.setdefault(opponent, {'opponent': opponent, 'games': 0, 'wins': 0, 'losses': 0})
        r['games'] += 1
        r['wins' if won else 'losses'] += 1
        timeline.append({
            'id': g.id, 'date': g.created_at.isoformat(), 'won': won, 'opponent': opponent,
            'score': mine, 'opponent_score': theirs, 'rating': stats['score'],
        })

    current = None
    if games:
        last_won = timeline[-1]['won']
        count = 0
        for t in reversed(timeline):
            if t['won'] != last_won:
                break
            count += 1
        current = {'type': 'W' if last_won else 'L', 'count': count}

    total = len(games)
    wins = stats['wins']
    return {
        'username': username,
        'games': total,
        'wins': wins,
        'losses': total - wins,
        'win_rate': round(100 * wins / total, 1) if total else None,
        'current_streak': current,
        'best_win_streak': best_streak,
        'points_for': points_for,
        'points_against': points_against,
        'avg_margin': round((points_for - points_against) / total, 1) if total else None,
        'timeline': timeline[-timeline_size:],
        'form': list(reversed(timeline[-form_size:])),   # newest first
        'rivals': _with_images(sorted(rivals.values(), key=lambda r: (-r['games'], r['opponent']))[:rivals_size]),
    }


def _with_images(rivals):
    images = dict(
        UserProfile.objects.filter(user__username__in=[r['opponent'] for r in rivals])
        .values_list('user__username', 'profile_image')
    )
    for r in rivals:
        r['image'] = images.get(r['opponent']) or None
    return rivals
