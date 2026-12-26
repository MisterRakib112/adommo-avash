from django.conf import settings
from django.db import models

from academics.models import Level, Version

# Which categories (sections) each level has. "All" is a view in the frontend, not a category.
CATEGORIES = {
    "ssc": ["board", "school", "advanced"],
    "hsc": ["board", "college", "varsity", "advanced"],
}
# Parts that are switched on today
ENABLED_LEVELS = {"ssc", "hsc"}
ENABLED_TYPES = {"mcq", "cq"}
# Marks of the parts of a CQ, by the number of parts. Always 10 in total.
# 4 parts: most subjects. 3 parts: the math subjects.
CQ_MARKS = {4: [1, 2, 3, 4], 3: [2, 4, 4]}

# Difficulty is measured, not chosen: see Question.difficulty
MIN_ATTEMPTS = 30


class Question(models.Model):
    """QUESTION in the ERD."""

    class Type(models.TextChoices):
        MCQ = "mcq", "MCQ"
        CQ = "cq", "CQ"

    class Category(models.TextChoices):
        BOARD = "board", "Board"
        SCHOOL = "school", "School"
        ADVANCED = "advanced", "Advanced & Important"
        COLLEGE = "college", "College"
        VARSITY = "varsity", "Varsity"

    version = models.CharField(max_length=2, choices=Version.choices)
    level = models.CharField(max_length=3, choices=Level.choices)
    type = models.CharField(max_length=3, choices=Type.choices, default=Type.MCQ)
    category = models.CharField(max_length=10, choices=Category.choices)
    # Source details: board + year for Board questions, institution (+ year) for School/College/Varsity
    board = models.CharField(max_length=30, blank=True)
    year = models.CharField(max_length=4, blank=True)
    institution = models.CharField(max_length=120, blank=True)

    subject = models.ForeignKey("academics.Subject", on_delete=models.PROTECT, related_name="questions")
    chapter = models.CharField(max_length=120)
    text = models.TextField()
    explanation = models.TextField(blank=True)

    # How students did on this question (updated with every practice answer and finished exam)
    attempts = models.PositiveIntegerField(default=0)
    correct = models.PositiveIntegerField(default=0)

    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="questions")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["version", "level", "type", "category"])]

    def __str__(self):
        return self.text[:60]

    @property
    def difficulty(self):
        """easy / medium / hard from the share of correct answers, or None until MIN_ATTEMPTS answers."""
        if self.attempts < MIN_ATTEMPTS:
            return None
        rate = self.correct / self.attempts
        return "easy" if rate >= 0.7 else "medium" if rate >= 0.4 else "hard"


class McqOption(models.Model):
    """MCQ_OPTION in the ERD. Every MCQ has 4 options (a-d), exactly one correct."""

    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="options")
    label = models.CharField(max_length=1)  # a, b, c, d
    text = models.CharField(max_length=500)
    is_correct = models.BooleanField(default=False)

    class Meta:
        ordering = ["label"]
        constraints = [models.UniqueConstraint(fields=["question", "label"], name="unique_option_label")]


class CqPart(models.Model):
    """One part (a, b, c, d) of a CQ. The stem is Question.text."""

    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="parts")
    label = models.CharField(max_length=1)  # a, b, c, d
    text = models.TextField()
    marks = models.PositiveSmallIntegerField()  # set by the server from CQ_MARKS
    answer = models.TextField(blank=True)  # model answer, optional

    class Meta:
        ordering = ["label"]
        constraints = [models.UniqueConstraint(fields=["question", "label"], name="unique_part_label")]
