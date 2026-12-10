from django.conf import settings
from django.db import models

from academics.models import Level, Version


class Exam(models.Model):
    """EXAM in the ERD. Built from questions in the bank, then published to one or more batches."""

    class Kind(models.TextChoices):
        DAILY = "daily", "Daily"
        WEEKLY = "weekly", "Weekly"
        MONTHLY = "monthly", "Monthly"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"

    title = models.CharField(max_length=150)
    kind = models.CharField(max_length=7, choices=Kind.choices, default=Kind.DAILY)
    version = models.CharField(max_length=2, choices=Version.choices)
    level = models.CharField(max_length=3, choices=Level.choices)
    subject = models.ForeignKey("academics.Subject", on_delete=models.PROTECT, related_name="exams")
    batches = models.ManyToManyField("academics.Batch", related_name="exams")
    start_at = models.DateTimeField()
    duration_minutes = models.PositiveIntegerField()
    shuffle_questions = models.BooleanField(default=True)
    shuffle_options = models.BooleanField(default=True)
    status = models.CharField(max_length=9, choices=Status.choices, default=Status.DRAFT)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="exams")
    created_at = models.DateTimeField(auto_now_add=True)
    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-start_at"]

    def __str__(self):
        return self.title


class ExamQuestion(models.Model):
    """EXAM_QUESTION: which questions are in an exam, in what order, worth how many marks."""

    exam = models.ForeignKey(Exam, on_delete=models.CASCADE, related_name="exam_questions")
    question = models.ForeignKey("questions.Question", on_delete=models.PROTECT, related_name="exam_uses")
    order = models.PositiveIntegerField()
    marks = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["order"]
        constraints = [models.UniqueConstraint(fields=["exam", "question"], name="question_once_per_exam")]
