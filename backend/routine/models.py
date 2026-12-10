from django.conf import settings
from django.db import models


class Day(models.TextChoices):
    SAT = "sat", "Saturday"
    SUN = "sun", "Sunday"
    MON = "mon", "Monday"
    TUE = "tue", "Tuesday"
    WED = "wed", "Wednesday"
    THU = "thu", "Thursday"


class ClassSession(models.Model):
    """One class in the weekly routine (CLASS_SESSION in the ERD).

    These rows are the admin's WORKING COPY (draft). Teachers and students never read them
    directly; they read the latest RoutinePublication, so half-finished edits stay hidden.
    """

    day = models.CharField(max_length=3, choices=Day.choices)
    start_time = models.TimeField()
    end_time = models.TimeField()
    batch = models.ForeignKey("academics.Batch", on_delete=models.PROTECT, related_name="class_sessions")
    subject = models.ForeignKey("academics.Subject", on_delete=models.PROTECT, related_name="class_sessions")
    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="class_sessions")
    room = models.ForeignKey("academics.Room", on_delete=models.PROTECT, related_name="class_sessions")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["day", "start_time"]

    def __str__(self):
        return f"{self.get_day_display()} {self.start_time:%H:%M} {self.subject} ({self.batch})"


class RoutinePublication(models.Model):
    """A frozen copy of the routine at the moment the admin pressed Publish."""

    published_at = models.DateTimeField(auto_now_add=True)
    published_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    sessions = models.JSONField()  # list of serialized ClassSession objects

    class Meta:
        ordering = ["-published_at"]
