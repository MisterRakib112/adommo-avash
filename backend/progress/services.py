"""The rules for goals, streaks and study time. All dates are Dhaka dates (settings.TIME_ZONE)."""
from datetime import timedelta

from django.db import transaction
from django.db.models import F
from django.utils import timezone

from .models import DailyActivity, StudentGoal

FRIDAY = 4
HEATMAP_WEEKS = 12


def goal_for(student):
    """The student's goal, or an unsaved one with the default numbers."""
    return StudentGoal.objects.filter(student=student).first() or StudentGoal(student=student)


def meets_goal(day, goal):
    return day.questions_answered >= goal.daily_questions or day.study_minutes >= goal.daily_study_minutes


def refresh_goal_met(student):
    """Check today again, after new activity or a changed goal. Past days keep their result."""
    day = DailyActivity.objects.filter(student=student, date=timezone.localdate()).first()
    if day:
        day.goal_met = meets_goal(day, goal_for(student))
        day.save(update_fields=["goal_met", "updated_at"])
    return day


@transaction.atomic
def record_activity(student, *, questions_answered=0, questions_correct=0, practice_seconds=0, exam_seconds=0,
                    video_seconds=0, focus_seconds=0, active_seconds=0):
    """Add to today's row. F() lets the database do the sum, so two requests at once both count."""
    day, _ = DailyActivity.objects.get_or_create(student=student, date=timezone.localdate())
    DailyActivity.objects.filter(pk=day.pk).update(
        questions_answered=F("questions_answered") + questions_answered,
        questions_correct=F("questions_correct") + questions_correct,
        practice_seconds=F("practice_seconds") + practice_seconds,
        exam_seconds=F("exam_seconds") + exam_seconds,
        video_seconds=F("video_seconds") + video_seconds,
        focus_seconds=F("focus_seconds") + focus_seconds,
        active_seconds=F("active_seconds") + active_seconds,
    )
    return refresh_goal_met(student)


def study_day_before(day):
    """The day before, jumping over Friday."""
    day -= timedelta(days=1)
    return day - timedelta(days=1) if day.weekday() == FRIDAY else day


def streak(student):
    """Goal-met days in a row. Fridays are ignored: they never add to a streak and never break one.
    Today not being met yet does not end the current streak."""
    today = timezone.localdate()
    met = DailyActivity.objects.filter(student=student, goal_met=True, date__lte=today).order_by("date")
    run = best = 0
    last = None
    for day in met.values_list("date", flat=True):
        if day.weekday() == FRIDAY:
            continue
        run = run + 1 if last == study_day_before(day) else 1
        best = max(best, run)
        last = day
    alive = last is not None and last >= study_day_before(today)
    return {"current": run if alive else 0, "best": best}


def saturday_of(day):
    return day - timedelta(days=(day.weekday() - 5) % 7)


def week_strip(days, today):
    """days = {date: DailyActivity}. Saturday to Friday of this week."""
    start = saturday_of(today)

    def status(date):
        if date.weekday() == FRIDAY:
            return "off"
        if date > today:
            return "future"
        day = days.get(date)
        if day and day.goal_met:
            return "met"
        return "partial" if day and day.has_activity else "none"

    return [{"date": d, "status": status(d)} for d in (start + timedelta(days=i) for i in range(7))]


def heatmap_start(today):
    return saturday_of(today) - timedelta(weeks=HEATMAP_WEEKS - 1)


def heatmap(days, today):
    """Level 0 = no study, 1 = under 20 minutes, 2 = under 40, 3 = under 60, 4 = an hour or more."""
    start = heatmap_start(today)
    cells = []
    for i in range((today - start).days + 1):
        date = start + timedelta(days=i)
        minutes = days[date].study_minutes if date in days else 0
        cells.append({"date": date, "minutes": minutes, "level": min(4, minutes // 20 + 1) if minutes else 0})
    return cells


def next_class(sessions, now):
    """The class running now, else the next one today, else None. now = Dhaka time."""
    clock = now.strftime("%H:%M")
    today = now.strftime("%a").lower()  # "sat", the same keys as routine.Day
    left = sorted((s for s in sessions if s["day"] == today and s["end_time"] > clock), key=lambda s: s["start_time"])
    if not left:
        return None
    s = left[0]
    return {"subject": s["subject_name"], "teacher": s["teacher_name"], "room": s["room_name"],
            "start": s["start_time"], "end": s["end_time"], "is_live": s["start_time"] <= clock}
