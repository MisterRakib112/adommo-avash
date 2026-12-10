from django.conf import settings
from django.db import models

from routine.models import Day


class AvailabilityRequest(models.Model):
    """The admin asks all teachers: 'Who is free on these days?'"""

    class Status(models.TextChoices):
        OPEN = "open", "Open"
        CLOSED = "closed", "Closed"

    title = models.CharField(max_length=150)
    note = models.TextField(blank=True)
    days = models.JSONField()  # e.g. ["sun", "mon"]
    subject = models.ForeignKey("academics.Subject", on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=6, choices=Status.choices, default=Status.OPEN)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class AvailabilityResponse(models.Model):
    """One teacher's answer. Only one per teacher per request (unique constraint)."""

    class Status(models.TextChoices):
        FREE = "free", "Free"
        NOT_FREE = "not_free", "Not free"

    request = models.ForeignKey(AvailabilityRequest, on_delete=models.CASCADE, related_name="responses")
    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="availability_responses")
    status = models.CharField(max_length=8, choices=Status.choices)
    note = models.TextField(blank=True)
    responded_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["request", "teacher"], name="one_response_per_teacher")]


class AvailabilitySlot(models.Model):
    """A time the teacher is free: a whole day, or start_time to end_time."""

    response = models.ForeignKey(AvailabilityResponse, on_delete=models.CASCADE, related_name="slots")
    day = models.CharField(max_length=3, choices=Day.choices)
    whole_day = models.BooleanField(default=False)
    start_time = models.TimeField(null=True, blank=True)
    end_time = models.TimeField(null=True, blank=True)

    class Meta:
        ordering = ["day", "start_time"]
