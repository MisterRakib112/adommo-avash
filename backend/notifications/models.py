from django.conf import settings
from django.db import models


class Notification(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    title = models.CharField(max_length=150)
    body = models.TextField(blank=True)
    link = models.CharField(max_length=200, blank=True)  # page to open in the frontend, e.g. /teacher/availability
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.name}: {self.title}"


def notify(users, title, body="", link=""):
    """Create one notification per user in a single query. Later, web push can be sent from here too."""
    Notification.objects.bulk_create([Notification(user=u, title=title, body=body, link=link) for u in users])
