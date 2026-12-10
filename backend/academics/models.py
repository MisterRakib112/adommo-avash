from django.db import models


class Level(models.TextChoices):
    SSC = "ssc", "SSC"
    HSC = "hsc", "HSC"


class Version(models.TextChoices):
    BANGLA = "bn", "Bangla Version"
    ENGLISH = "en", "English Version"


class Subject(models.Model):
    name = models.CharField(max_length=60, unique=True)
    for_ssc = models.BooleanField(default=True)
    for_hsc = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Batch(models.Model):
    """A group of students who study together, e.g. 'HSC 26 - Section A'."""

    name = models.CharField(max_length=80, unique=True)
    level = models.CharField(max_length=3, choices=Level.choices)
    version = models.CharField(max_length=2, choices=Version.choices, default=Version.BANGLA)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["level", "name"]
        verbose_name_plural = "batches"

    def __str__(self):
        return self.name


class Room(models.Model):
    name = models.CharField(max_length=40, unique=True)
    capacity = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name
