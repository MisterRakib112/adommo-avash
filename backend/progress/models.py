from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class StudentGoal(models.Model):
    """What a student wants to do each day. No row yet = the defaults below."""

    student = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="goal")
    daily_questions = models.PositiveIntegerField(default=20, validators=[MinValueValidator(5), MaxValueValidator(200)])
    daily_study_minutes = models.PositiveIntegerField(default=60, validators=[MinValueValidator(10), MaxValueValidator(600)])
    daily_video_minutes = models.PositiveIntegerField(default=30, validators=[MinValueValidator(5), MaxValueValidator(300)])

    def __str__(self):
        return f"Goal: {self.student.name}"


class DailyActivity(models.Model):
    """What one student did on one day (Dhaka date). Change it only with services.record_activity."""

    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="daily_activity")
    date = models.DateField()
    questions_answered = models.PositiveIntegerField(default=0)
    questions_correct = models.PositiveIntegerField(default=0)
    practice_seconds = models.PositiveIntegerField(default=0)
    exam_seconds = models.PositiveIntegerField(default=0)
    video_seconds = models.PositiveIntegerField(default=0)
    focus_seconds = models.PositiveIntegerField(default=0)  # logged by the student with the focus timer
    active_seconds = models.PositiveIntegerField(default=0)  # all time on the site
    goal_met = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date"]
        verbose_name_plural = "daily activity"
        # The unique constraint is also the (student, date) index
        constraints = [models.UniqueConstraint(fields=["student", "date"], name="one_activity_row_per_day")]

    def __str__(self):
        return f"{self.student_id} {self.date}"

    @property
    def study_minutes(self):
        # active_seconds already contains practice, exams and videos, so they are never added together
        on_site = max(self.active_seconds, self.practice_seconds + self.exam_seconds + self.video_seconds)
        return (on_site + self.focus_seconds) // 60

    @property
    def has_activity(self):
        return self.questions_answered > 0 or self.study_minutes > 0
