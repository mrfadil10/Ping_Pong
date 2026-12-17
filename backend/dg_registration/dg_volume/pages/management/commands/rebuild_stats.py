from django.core.management.base import BaseCommand

from pages.models import UserProfile
from pages.stats import replay


class Command(BaseCommand):
    help = ("Recompute every player's counters (wins, streaks, level, rating...) by replaying "
            "all matches in order. Ratings depend on opponents, so everyone is rebuilt together.")

    def handle(self, *args, **options):
        before = {p.user.username: (p.wins, p.loss, p.total_game, p.score)
                  for p in UserProfile.objects.select_related('user')}
        after = replay()
        changed = 0
        for name, s in after.items():
            now = (s['wins'], s['loss'], s['total_game'], s['score'])
            if before.get(name) != now:
                changed += 1
                b = before.get(name)
                self.stdout.write(f"{name}: {b[2]} games {b[0]}W/{b[1]}L rating {b[3]}"
                                  f" -> {now[2]} games {now[0]}W/{now[1]}L rating {now[3]}")
        self.stdout.write(self.style.SUCCESS(f"Rebuilt {len(after)} profiles, {changed} changed."))
