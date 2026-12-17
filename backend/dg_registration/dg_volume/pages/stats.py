"""Player statistics.

The GameResult rows are the record of every match. A profile's counters (wins, loss,
streaks, level, rating...) are derived from them: `apply_result` is the one rule that
turns a match into counter changes, used by the live game and by `rebuild_stats`.

`score` is an Elo rating. Everyone starts at 1000; beating a stronger player is worth more
than beating a weaker one, and a wide margin counts a little extra. A player is
"unranked" until they have finished PLACEMENT_GAMES matches.
"""
import math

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

START_RATING = 1000
MIN_RATING = 100
PLACEMENT_GAMES = 3
PROVISIONAL_GAMES = 10      # ratings move faster while a player is new
K_NEW = 40
K_SETTLED = 24


def expected(mine, theirs):
    """Chance of winning against `theirs`, by the Elo formula."""
    return 1 / (1 + 10 ** ((theirs - mine) / 400))


def rating_change(mine, theirs, won, games_played, my_score, their_score):
    """Rating points gained (or lost, negative) from one match."""
    k = K_NEW if games_played < PROVISIONAL_GAMES else K_SETTLED
    # 5-4 counts as an ordinary result; 5-0 counts up to 50% more.
    top = max(my_score, their_score, 1)
    margin = 1 + 0.5 * abs(my_score - their_score) / top
    change = k * margin * ((1 if won else 0) - expected(mine, theirs))
    change = math.ceil(change) if won else math.floor(change)   # a win always gains, a loss always costs
    return max(change, MIN_RATING - mine)


def is_ranked(total_game):
    return total_game >= PLACEMENT_GAMES


def achievements_for(wins, level):
    """Badges earned beyond Rookie: First Win, then one for every two levels up to 14."""
    return (1 if wins >= 1 else 0) + min(max(level, 0) // 2, 7)


def empty_stats():
    stats = {field: 0 for field in STAT_FIELDS}
    stats['score'] = START_RATING
    stats['score_table'] = []
    return stats


def stats_of(profile):
    stats = {field: getattr(profile, field) for field in STAT_FIELDS}
    stats['score_table'] = list(profile.score_table or [])
    return stats


def apply_result(stats, won, my_score, their_score, opponent_rating=START_RATING):
    """Return new stats after one match (`stats` is not changed)."""
    s = dict(stats, score_table=list(stats['score_table']))
    s['score'] += rating_change(stats['score'], opponent_rating, won, stats['total_game'], my_score, their_score)
    if won:
        s['wins'] += 1
        s['consecutive_wins'] += 1
        s['consecutive_los'] = 0
        s['percent'] += WIN_XP
    else:
        s['loss'] += 1
        s['consecutive_los'] += 1
        s['consecutive_wins'] = 0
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


def play_match(stats1, stats2, winner_is_1, p1_score, p2_score):
    """New stats for both players of one match; both ratings move from their values before it."""
    new1 = apply_result(stats1, winner_is_1, p1_score, p2_score, stats2['score'])
    new2 = apply_result(stats2, not winner_is_1, p2_score, p1_score, stats1['score'])
    return new1, new2


def _rating_fields(old1, new1, old2, new2):
    return {
        'player1_rating': new1['score'], 'player1_delta': new1['score'] - old1['score'],
        'player2_rating': new2['score'], 'player2_delta': new2['score'] - old2['score'],
    }


def record_match(p1_name, p2_name, winner_name, p1_score, p2_score, p1_fit, p2_fit):
    """Save one finished match and both players' counters together, or nothing."""
    with transaction.atomic():
        profiles = {
            p.user.username: p
            for p in UserProfile.objects.select_for_update().select_related('user')
            .filter(user__username__in=[p1_name, p2_name])
        }
        player1, player2 = profiles[p1_name], profiles[p2_name]
        old1, old2 = stats_of(player1), stats_of(player2)
        new1, new2 = play_match(old1, old2, winner_name == p1_name, p1_score, p2_score)
        game = GameResult.objects.create(
            player1=p1_name, player2=p2_name, winner=winner_name,
            player1_score=p1_score, player2_score=p2_score,
            imagePlayer1=player1.profile_image, imagePlayer2=player2.profile_image,
            player1_fit=p1_fit, player2_fit=p2_fit,
            **_rating_fields(old1, new1, old2, new2),
        )
        for profile, new in ((player1, new1), (player2, new2)):
            profile.games.add(game)
            UserProfile.objects.filter(pk=profile.pk).update(**new)
        return game


def replay(game_model=GameResult, profile_model=UserProfile):
    """Recompute every profile and every match's rating change by replaying all matches in order.

    Ratings depend on the opponent's rating at the time, so one player cannot be rebuilt
    alone. Takes the model classes so a data migration can pass its historical models.
    Returns {username: stats} for every profile.
    """
    stats = {}

    def get(name):
        return stats.setdefault(name, empty_stats())

    for g in game_model.objects.order_by('created_at', 'id'):
        old1, old2 = get(g.player1), get(g.player2)
        new1, new2 = play_match(old1, old2, g.winner == g.player1, g.player1_score, g.player2_score)
        fields = _rating_fields(old1, new1, old2, new2)
        if any(getattr(g, k) != v for k, v in fields.items()):
            game_model.objects.filter(pk=g.pk).update(**fields)
        stats[g.player1], stats[g.player2] = new1, new2
    result = {}
    for profile in profile_model.objects.select_related('user'):
        name = profile.user.username
        new = stats.get(name) or empty_stats()
        profile_model.objects.filter(pk=profile.pk).update(**new)
        result[name] = new
    return result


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
    wins = 0
    timeline, rivals = [], {}
    points_for = points_against = 0
    best_streak = streak = 0
    for g in games:
        is_p1 = g.player1 == username
        mine, theirs = (g.player1_score, g.player2_score) if is_p1 else (g.player2_score, g.player1_score)
        opponent = g.player2 if is_p1 else g.player1
        won = g.winner == username
        wins += won
        points_for += mine
        points_against += theirs
        streak = streak + 1 if won else 0
        best_streak = max(best_streak, streak)
        r = rivals.setdefault(opponent, {'opponent': opponent, 'games': 0, 'wins': 0, 'losses': 0})
        r['games'] += 1
        r['wins' if won else 'losses'] += 1
        timeline.append({
            'id': g.id, 'date': g.created_at.isoformat(), 'won': won, 'opponent': opponent,
            'score': mine, 'opponent_score': theirs,
            'rating': g.player1_rating if is_p1 else g.player2_rating,
            'delta': g.player1_delta if is_p1 else g.player2_delta,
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
    profile = UserProfile.objects.filter(user__username=username).only('score', 'total_game').first()
    return {
        'username': username,
        **standing(profile.score if profile else START_RATING, profile.total_game if profile else total),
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


def ranked_profiles():
    """Live accounts as the leaderboard lists them, best first."""
    return (UserProfile.objects.select_related('user')
            .filter(user__is_active=True, is_deleted=False)
            .order_by('-score', '-wins', 'user__username'))


def standing(rating, total_game):
    """A player's rating, and their rank among ranked players (None while in placement)."""
    ranked = is_ranked(total_game)
    rank = None
    if ranked:
        rank = 1 + ranked_profiles().filter(total_game__gte=PLACEMENT_GAMES, score__gt=rating).count()
    return {
        'rating': rating,
        'ranked': ranked,
        'rank': rank,
        'placement_left': max(0, PLACEMENT_GAMES - total_game),
    }


def _with_images(rivals):
    images = dict(
        UserProfile.objects.filter(user__username__in=[r['opponent'] for r in rivals])
        .values_list('user__username', 'profile_image')
    )
    for r in rivals:
        r['image'] = images.get(r['opponent']) or None
    return rivals
