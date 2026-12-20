from datetime import timedelta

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
    last_beat_at = models.DateTimeField(null=True, blank=True)  # the last heartbeat of the study tracker
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date"]
        verbose_name_plural = "daily activity"
        # The unique constraint is also the (student, date) index
        constraints = [models.UniqueConstraint(fields=["student", "date"], name="one_activity_row_per_day")]

    def __str__(self):
        return f"{self.student_id} {self.date}"

    @property
    def study_seconds(self):
        # active_seconds already contains practice, exams and videos, so they are never added together
        on_site = max(self.active_seconds, self.practice_seconds + self.exam_seconds + self.video_seconds)
        return on_site + self.focus_seconds

    @property
    def study_minutes(self):
        return self.study_seconds // 60

    @property
    def focus_minutes(self):
        return self.focus_seconds // 60

    @property
    def has_activity(self):
        return self.questions_answered > 0 or self.study_minutes > 0


class FocusTimer(models.Model):
    """The focus timer a student has running now. The row goes away when the time is logged or thrown away."""

    student = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="focus_timer")
    minutes = models.PositiveIntegerField(validators=[MinValueValidator(5), MaxValueValidator(120)])
    started_at = models.DateTimeField()
    # Time the heartbeats already counted while the timer ran, so it is not counted again as focus time
    counted_seconds = models.PositiveIntegerField(default=0)

    @property
    def ends_at(self):
        return self.started_at + timedelta(minutes=self.minutes)

    def __str__(self):
        return f"Focus timer of {self.student_id}"


class PracticeSet(models.Model):
    """One round of practice: the questions the server gave to one student."""

    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="practice_sets")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Set {self.pk} of {self.student_id}"


class PracticeAnswer(models.Model):
    """One question of a set. The row is made with the set and filled once, so an answer cannot count twice."""

    practice_set = models.ForeignKey(PracticeSet, on_delete=models.CASCADE, related_name="answers")
    # CASCADE: practice must not stop a teacher from deleting a question
    question = models.ForeignKey("questions.Question", on_delete=models.CASCADE, related_name="practice_answers")
    chosen = models.CharField(max_length=1, blank=True, default="")  # the option label; options are remade on every edit
    is_correct = models.BooleanField(default=False)
    seconds = models.PositiveIntegerField(default=0)
    answered_at = models.DateTimeField(null=True, blank=True)  # null = not answered yet

    class Meta:
        constraints = [models.UniqueConstraint(fields=["practice_set", "question"], name="question_once_per_set")]


class Mistake(models.Model):
    """The mistake book. A wrong answer in practice or an exam adds the question; one correct answer removes it."""

    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="mistakes")
    question = models.ForeignKey("questions.Question", on_delete=models.CASCADE)
    wrong_at = models.DateTimeField()  # the last time it was answered wrong

    class Meta:
        constraints = [models.UniqueConstraint(fields=["student", "question"], name="one_mistake_per_question")]


class Bookmark(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookmarks")
    question = models.ForeignKey("questions.Question", on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["student", "question"], name="one_bookmark_per_question")]
