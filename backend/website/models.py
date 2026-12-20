from django.db import models


class FeePlan(models.Model):
    """One card in "Courses and fees" on the website. The admin writes these on /admin/website."""

    class Kind(models.TextChoices):
        COURSE = "course", "Course"
        MODEL_TEST = "model_test", "Model test"

    class Level(models.TextChoices):
        SSC = "ssc", "SSC"
        HSC = "hsc", "HSC"
        BOTH = "both", "SSC and HSC"

    class Mode(models.TextChoices):
        ONLINE = "online", "Online"
        OFFLINE = "offline", "Offline"
        BOTH = "both", "Online and offline"

    class PriceUnit(models.TextChoices):
        ONE_TIME = "one_time", "One time"
        PER_MONTH = "per_month", "Per month"
        FULL_COURSE = "full_course", "Full course"

    title = models.CharField(max_length=80)
    kind = models.CharField(max_length=10, choices=Kind.choices)
    level = models.CharField(max_length=4, choices=Level.choices)
    mode = models.CharField(max_length=7, choices=Mode.choices)
    price = models.PositiveIntegerField()  # taka
    regular_price = models.PositiveIntegerField(null=True, blank=True)  # shown crossed out when higher than price
    price_unit = models.CharField(max_length=11, choices=PriceUnit.choices)
    duration = models.CharField(max_length=40, blank=True, default="")  # e.g. "6 months" or "20 tests"
    description = models.CharField(max_length=160, blank=True, default="")
    features = models.JSONField(blank=True, default=list)  # up to 6 short lines
    is_popular = models.BooleanField(default=False)
    is_visible = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "id"]

    def __str__(self):
        return self.title
