from django.conf import settings
from django.db import models


class Doubt(models.Model):
    """A question from a student to the teachers of one subject, with its answer. Other students never see it."""

    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="doubts")
    subject = models.ForeignKey("academics.Subject", on_delete=models.PROTECT, related_name="doubts")
    text = models.TextField(blank=True)
    # In the database for the same reason as TeacherProfile.photo. Max 300 KB each.
    # shortcut: photos fill the database, move them to file storage when there is one (the video uploads need it too)
    photo = models.BinaryField(null=True)
    photo_type = models.CharField(max_length=20, blank=True, default="")  # e.g. image/webp, empty = no photo
    created_at = models.DateTimeField(auto_now_add=True)

    answer = models.TextField(blank=True)
    answered_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="answered_doubts")
    answered_at = models.DateTimeField(null=True)  # null = still waiting

    class Meta:
        ordering = ["-id"]

    def __str__(self):
        return f"{self.student.name}: {self.text[:50] or 'photo'}"
