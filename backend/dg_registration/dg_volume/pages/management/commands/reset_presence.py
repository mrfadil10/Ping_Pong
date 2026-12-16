from django.core.management.base import BaseCommand

from pages import presence


class Command(BaseCommand):
    help = "Mark everyone offline (run at server start, before any socket connects)."

    def handle(self, *args, **options):
        changed = presence.reset()
        self.stdout.write(f"Presence reset ({changed} users were marked online).")
