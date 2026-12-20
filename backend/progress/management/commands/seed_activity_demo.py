"""python manage.py seed_activity_demo

Fills the last 60 days with made-up activity for the demo students, to see the charts with data.
Only works on a local SQLite database, so it can never reach the live one.
"""
import random
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from django.utils import timezone

from accounts.models import User
from progress.models import DailyActivity
from progress.services import FRIDAY, goal_for, meets_goal

DAYS = 60


class Command(BaseCommand):
    help = "Made-up study activity for the demo students (SQLite only)."

    @transaction.atomic
    def handle(self, *args, **options):
        if connection.vendor != "sqlite":
            raise CommandError("This only runs on a local SQLite database. Nothing was changed.")
        # The phone numbers of seed_demo. Students you register yourself stay empty.
        students = User.objects.filter(role=User.Role.STUDENT, phone__startswith="017000000")
        today = timezone.localdate()
        rows = []
        for student in students:
            rng = random.Random(student.phone)  # the same numbers every time
            goal = goal_for(student)
            for back in range(DAYS):
                date = today - timedelta(days=back)
                if back and rng.random() < (0.6 if date.weekday() == FRIDAY else 0.15):
                    continue  # a day off
                answered = rng.randint(4, 34)
                practice = answered * rng.randint(40, 80)
                day = DailyActivity(
                    student=student, date=date, questions_answered=answered,
                    questions_correct=round(answered * rng.uniform(0.45, 0.95)), practice_seconds=practice,
                    active_seconds=practice + rng.randint(2, 30) * 60,
                    focus_seconds=rng.choice([0, 0, 0, 15, 25]) * 60,
                )
                day.goal_met = meets_goal(day, goal)
                rows.append(day)
        DailyActivity.objects.filter(student__in=students).delete()
        DailyActivity.objects.bulk_create(rows)
        self.stdout.write(self.style.SUCCESS(f"Demo activity: {len(rows)} days for {len(students)} students."))
