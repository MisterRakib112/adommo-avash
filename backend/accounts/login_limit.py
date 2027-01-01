"""Stops password guessing, on the website and on /django-admin/. Only wrong passwords are counted.

shortcut: the counts live in this process's memory, which is right for the one gunicorn worker on Render's free plan.
Use a shared cache (Redis) in settings.CACHES when there are more workers.
"""
from hashlib import sha256

from django.contrib.auth.backends import BaseBackend
from django.contrib.auth.signals import user_login_failed
from django.core.cache import cache
from django.core.exceptions import PermissionDenied
from django.dispatch import receiver
from rest_framework.throttling import SimpleRateThrottle

WINDOW = 15 * 60  # seconds, from the first wrong password


def client_ip(request):
    """Render is behind Cloudflare, which sets this header itself, so a visitor cannot fake it."""
    return (request.META.get("HTTP_CF_CONNECTING_IP") or request.META.get("REMOTE_ADDR", "")) if request else ""


def limits(request, phone):
    """[(cache key, wrong passwords allowed)]. The strict one is for one phone number from one place, so nobody can
    easily lock out someone else, and a class on the same wifi does not lock itself out."""
    ip = client_ip(request)
    rules = [(("phone+ip", phone, ip), 10), (("phone", phone), 50), (("ip", ip), 100)]
    return [(f"login:{sha256(repr(key).encode()).hexdigest()}", limit) for key, limit in rules]


def is_blocked(request, phone):
    return any(cache.get(key, 0) >= limit for key, limit in limits(request, phone))


class LoginLimitBackend(BaseBackend):
    """First in AUTHENTICATION_BACKENDS. Never logs anyone in; refuses while there were too many wrong passwords."""

    def authenticate(self, request, phone=None, username=None, password=None):
        if is_blocked(request, phone or username):  # the Django admin site calls it username
            raise PermissionDenied


@receiver(user_login_failed)
def count_wrong_password(sender, credentials, request=None, **kwargs):
    phone = credentials.get("phone") or credentials.get("username")
    if is_blocked(request, phone):  # refused without a look at the password. Counting it would lock the owner out everywhere
        return
    for key, _ in limits(request, phone):
        cache.add(key, 0, WINDOW)
        try:
            cache.incr(key)
        except ValueError:  # it ran out just now
            pass


class RegisterThrottle(SimpleRateThrottle):
    """Enough for a whole class that signs up on one wifi."""

    rate = "100/hour"

    def get_cache_key(self, request, view):
        return f"register:{client_ip(request)}"
