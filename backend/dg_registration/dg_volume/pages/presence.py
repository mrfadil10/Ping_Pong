"""Who is online, decided by the server from open PrivateChat sockets.

Each user's open connections are counted in the shared cache (Redis), so a user with
two tabs stays online until the last one closes. UserProfile.is_online mirrors it.
"""
from asgiref.sync import sync_to_async
from django.core.cache import cache

from .models import UserProfile


def _key(username):
    return f"presence:{username}"


async def connected(username):
    """Count a new connection; True if the user just came online."""
    await cache.aadd(_key(username), 0, timeout=None)
    count = await cache.aincr(_key(username))
    if count == 1:
        await _set_online(username, True)
    return count == 1


async def disconnected(username):
    """Count a closed connection; True if the user just went offline."""
    try:
        count = await cache.adecr(_key(username))
    except ValueError:  # no counter (e.g. after a restart)
        count = 0
    if count <= 0:
        await cache.adelete(_key(username))
        await _set_online(username, False)
        return True
    return False


@sync_to_async
def _set_online(username, value):
    UserProfile.objects.filter(user__username=username).update(is_online=value)


@sync_to_async
def online_usernames():
    return list(UserProfile.objects.filter(is_online=True).values_list("user__username", flat=True))


def reset():
    """At startup no socket is open yet: everyone is offline."""
    names = list(UserProfile.objects.values_list("user__username", flat=True))
    cache.delete_many([_key(n) for n in names])
    return UserProfile.objects.filter(is_online=True).update(is_online=False)
