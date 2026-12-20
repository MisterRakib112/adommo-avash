from django.conf import settings
from django.db import models

from academics.models import Level


class Video(models.Model):
    """A YouTube video for students. The admin adds these on /admin/videos."""

    class Version(models.TextChoices):
        BANGLA = "bn", "Bangla Version"
        ENGLISH = "en", "English Version"
        BOTH = "both", "Both versions"

    name = models.CharField(max_length=120)
    youtube_id = models.CharField(max_length=11)
    level = models.CharField(max_length=3, choices=Level.choices)
    version = models.CharField(max_length=4, choices=Version.choices)
    subject = models.ForeignKey("academics.Subject", on_delete=models.PROTECT, related_name="videos")
    chapter = models.CharField(max_length=120)
    is_visible = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # shortcut: a chapter lists its videos in the order they were added, add display_order when that is not enough
        ordering = ["id"]

    @property
    def url(self):
        return f"https://www.youtube.com/watch?v={self.youtube_id}"

    def __str__(self):
        return self.name


class VideoProgress(models.Model):
    """How much of one video one student has watched. Change it only with services.watch."""

    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="video_progress")
    video = models.ForeignKey(Video, on_delete=models.CASCADE, related_name="progress")
    ranges = models.JSONField(default=list)  # the parts that were played, [[from, to], ...] in seconds, sorted, no overlap
    duration = models.PositiveIntegerField(default=0)  # seconds, as the student's player reported it
    position = models.PositiveIntegerField(default=0)  # where to go on
    last_watched_at = models.DateTimeField(null=True)
    done_at = models.DateTimeField(null=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["student", "video"], name="one_progress_per_video")]

    @property
    def percent(self):
        watched = sum(end - start for start, end in self.ranges)
        return min(100, int(100 * watched / self.duration)) if self.duration else 0
