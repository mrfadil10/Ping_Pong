"""Checks for a finished eight-player tournament sent by the client.

Bracket: matches 0-3 are the quarter-finals (players 0v1, 2v3, 4v5, 6v7); match 4 is
played by the winners of 0 and 1, match 5 by the winners of 2 and 3, and the final
(match 6) by the winners of 4 and 5.
"""
from .consumers import ALLOWED_GOALS

SIZE = 8
NAME_MAX = 15
FEEDS = {4: (0, 1), 5: (2, 3), 6: (4, 5)}


class Invalid(ValueError):
    pass


def _winner(match):
    return match[match['winner']]


def clean_tournament(data):
    """Return (goal, players, matches, champion) in a normalised form, or raise Invalid."""
    if not isinstance(data, dict):
        raise Invalid("Send the tournament as an object.")
    goal = data.get('goal')
    if goal not in ALLOWED_GOALS:
        raise Invalid(f"The goal must be one of {', '.join(map(str, ALLOWED_GOALS))}.")

    players = data.get('players')
    if not isinstance(players, list) or len(players) != SIZE or not all(isinstance(p, str) for p in players):
        raise Invalid(f"A tournament has exactly {SIZE} players.")
    players = [p.strip() for p in players]
    if any(not p or len(p) > NAME_MAX for p in players):
        raise Invalid(f"Each name must be 1 to {NAME_MAX} characters.")
    if len({p.lower() for p in players}) != SIZE:
        raise Invalid("Player names must be different.")

    raw = data.get('matches')
    if not isinstance(raw, list) or len(raw) != 7:
        raise Invalid("A tournament has exactly 7 matches.")
    matches = []
    for i, m in enumerate(raw):
        if not isinstance(m, dict) or m.get('winner') not in ('a', 'b'):
            raise Invalid(f"Match {i + 1} has no winner.")
        if i < 4:
            a, b = players[2 * i], players[2 * i + 1]
        else:
            first, second = FEEDS[i]
            a, b = _winner(matches[first]), _winner(matches[second])
        if (str(m.get('a', '')).strip(), str(m.get('b', '')).strip()) != (a, b):
            raise Invalid(f"Match {i + 1} does not follow the bracket.")
        score = m.get('score')
        if (not isinstance(score, list) or len(score) != 2
                or not all(isinstance(s, int) and not isinstance(s, bool) for s in score)):
            raise Invalid(f"Match {i + 1} needs a score.")
        won, lost = (score[0], score[1]) if m['winner'] == 'a' else (score[1], score[0])
        if won != goal or not 0 <= lost < goal:
            raise Invalid(f"Match {i + 1}'s score does not fit a first-to-{goal} match.")
        matches.append({'a': a, 'b': b, 'winner': m['winner'], 'score': [score[0], score[1]]})

    return goal, players, matches, _winner(matches[6])


def as_dict(t):
    return {
        'id': t.id, 'goal': t.goal, 'players': t.players, 'matches': t.matches,
        'champion': t.champion, 'created_at': t.created_at,
    }
