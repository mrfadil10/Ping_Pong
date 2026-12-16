from django.core.management.base import BaseCommand

from pages.models import UserProfile
from pages.stats import rebuild


class Command(BaseCommand):
    help = "Recompute every player's counters (wins, streaks, level, score...) from their match history."

    def add_arguments(self, parser):
        parser.add_argument('usernames', nargs='*', help='Only these players (default: everyone).')

    def handle(self, *args, **options):
        profiles = UserProfile.objects.select_related('user')
        if options['usernames']:
            profiles = profiles.filter(user__username__in=options['usernames'])
        changed = 0
        for profile in profiles:
            before = (profile.wins, profile.loss, profile.total_game)
            stats = rebuild(profile)
            if before != (stats['wins'], stats['loss'], stats['total_game']):
                changed += 1
                self.stdout.write(f"{profile.user.username}: {before[2]} games {before[0]}W/{before[1]}L"
                                  f" -> {stats['total_game']} games {stats['wins']}W/{stats['loss']}L")
        self.stdout.write(self.style.SUCCESS(f"Rebuilt {profiles.count()} profiles, {changed} changed."))
