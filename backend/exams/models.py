from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone

from academics.models import Level, Version

# Answers are taken this long after the end, for slow networks. Results open only after it.
GRACE = timedelta(seconds=30)
LONGEST_EXAM = timedelta(minutes=240)  # also the limit in the exam builder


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

    @property
    def end_at(self):
        """The same moment for everyone, also for a student who starts late."""
        return self.start_at + timedelta(minutes=self.duration_minutes)

    @property
    def closes_at(self):
        """No more answers from here on. Marks, ranks and correct answers may be shown."""
        return self.end_at + GRACE


def open_exam_ids():
    """Exams that are not over, drafts too. Their correct answers must not be shown anywhere."""
    now = timezone.now()
    return [e.id for e in Exam.objects.filter(start_at__gt=now - LONGEST_EXAM - GRACE) if e.closes_at > now]


class ExamQuestion(models.Model):
    """EXAM_QUESTION: which questions are in an exam, in what order, worth how many marks."""

    exam = models.ForeignKey(Exam, on_delete=models.CASCADE, related_name="exam_questions")
    # MCQ only: marks and ranks come from one chosen letter per question
    question = models.ForeignKey("questions.Question", on_delete=models.PROTECT, related_name="exam_uses", limit_choices_to={"type": "mcq"})
    order = models.PositiveIntegerField()
    marks = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["order"]
        constraints = [models.UniqueConstraint(fields=["exam", "question"], name="question_once_per_exam")]


class ExamAttempt(models.Model):
    """One student's one try at one exam. The rules are in services.py."""

    exam = models.ForeignKey(Exam, on_delete=models.PROTECT, related_name="attempts")
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="exam_attempts")
    # The batch on exam day, so ranks stay the same when a student moves to another batch
    batch = models.ForeignKey("academics.Batch", on_delete=models.PROTECT, related_name="exam_attempts")
    started_at = models.DateTimeField()
    last_saved_at = models.DateTimeField(null=True, blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)  # null = not handed in; the saved answers still count
    score = models.PositiveIntegerField(default=0)  # kept up to date with every saved answer; secret until the exam is over
    counted_at = models.DateTimeField(null=True, blank=True)  # when it was added to activity, mistake book and questions

    class Meta:
        constraints = [models.UniqueConstraint(fields=["exam", "student"], name="one_try_per_exam")]
        indexes = [models.Index(fields=["exam"], condition=models.Q(counted_at=None), name="exam_attempt_not_counted")]

    def __str__(self):
        return f"{self.student_id} in {self.exam_id}"


class ExamAnswer(models.Model):
    """The answer saved last for one question. No row = not answered."""

    attempt = models.ForeignKey(ExamAttempt, on_delete=models.CASCADE, related_name="answers")
    exam_question = models.ForeignKey(ExamQuestion, on_delete=models.PROTECT, related_name="answers")
    chosen = models.CharField(max_length=1)  # the option label; options are remade on every edit
    is_correct = models.BooleanField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["attempt", "exam_question"], name="one_answer_per_exam_question")]
