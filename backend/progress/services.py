"""The rules for goals, streaks, study time and practice. All dates are Dhaka dates (settings.TIME_ZONE)."""
from datetime import timedelta

from django.db import transaction
from django.db.models import Count, Exists, F, OuterRef, Q, Sum
from django.db.models.functions import Greatest
from django.utils import timezone

from exams.models import ExamQuestion, open_exam_ids
from questions.models import ENABLED_LEVELS, Question

from .models import DailyActivity, FocusTimer, Mistake, PracticeAnswer, PracticeSet, StudentGoal

FRIDAY = 4
HEATMAP_WEEKS = 12
SET_SIZE = 10
MAX_ANSWER_SECONDS = 120  # a longer wait on one question is not study time
MAX_BEAT_SECONDS = 60
MAX_DAY_SECONDS = 12 * 60 * 60  # tracked and focus time together
TIMER_KEPT = timedelta(hours=12)  # a focus timer nobody logged is forgotten after this
REAL_STUDY_MINUTES = 10  # just opening the site is not a study day yet
# DailyActivity.study_seconds, for the database
STUDY_SECONDS = Greatest(F("active_seconds"), F("practice_seconds") + F("exam_seconds") + F("video_seconds")) + F("focus_seconds")


def goal_for(student):
    """The student's goal, or an unsaved one with the default numbers."""
    return StudentGoal.objects.filter(student=student).first() or StudentGoal(student=student)


def meets_goal(day, goal):
    return day.questions_answered >= goal.daily_questions or day.study_minutes >= goal.daily_study_minutes


def refresh_goal_met(student, date=None):
    """Check today again, after new activity or a changed goal. A past day can become met, but never lose it."""
    today = timezone.localdate()
    day = DailyActivity.objects.filter(student=student, date=date or today).first()
    if day:
        day.goal_met = meets_goal(day, goal_for(student)) or (day.date < today and day.goal_met)
        day.save(update_fields=["goal_met", "updated_at"])
    return day


@transaction.atomic
def record_activity(student, *, questions_answered=0, questions_correct=0, practice_seconds=0, exam_seconds=0,
                    video_seconds=0, focus_seconds=0, active_seconds=0, date=None):
    """Add to the row of one day, today if no date is given (exams give the day of the exam).
    F() lets the database do the sum, so two requests at once both count."""
    date = date or timezone.localdate()
    day, _ = DailyActivity.objects.get_or_create(student=student, date=date)
    DailyActivity.objects.filter(pk=day.pk).update(
        questions_answered=F("questions_answered") + questions_answered,
        questions_correct=F("questions_correct") + questions_correct,
        practice_seconds=F("practice_seconds") + practice_seconds,
        exam_seconds=F("exam_seconds") + exam_seconds,
        video_seconds=F("video_seconds") + video_seconds,
        focus_seconds=F("focus_seconds") + focus_seconds,
        active_seconds=F("active_seconds") + active_seconds,
    )
    return refresh_goal_met(student, date)


# ---- Study time ----

def lock_day(student, date):
    """The row of one day, locked until the transaction ends."""
    DailyActivity.objects.get_or_create(student=student, date=date)
    return DailyActivity.objects.select_for_update().get(student=student, date=date)


def within_day_limit(day, seconds):
    return max(0, min(seconds, MAX_DAY_SECONDS - day.active_seconds - day.focus_seconds))


@transaction.atomic
def heartbeat(student, seconds):
    """Active time on the site since the last heartbeat. Never more than the time that really passed,
    so two open tabs or a repeated request cannot count twice."""
    now = timezone.now()
    day = lock_day(student, timezone.localdate(now))
    passed = round((now - day.last_beat_at).total_seconds()) if day.last_beat_at else MAX_BEAT_SECONDS
    seconds = within_day_limit(day, min(seconds, MAX_BEAT_SECONDS, passed))
    DailyActivity.objects.filter(pk=day.pk).update(last_beat_at=now)
    timer = focus_timer(student)
    if timer and now < timer.ends_at:
        during = min(seconds, int((now - timer.started_at).total_seconds()))
        FocusTimer.objects.filter(pk=timer.pk).update(counted_seconds=F("counted_seconds") + during)
    return record_activity(student, active_seconds=seconds)


def focus_timer(student):
    return FocusTimer.objects.filter(student=student, started_at__gt=timezone.now() - TIMER_KEPT).first()


def start_focus(student, minutes):
    """A timer that is already there stays, so a double tap or a second phone cannot restart it."""
    now = timezone.now()
    FocusTimer.objects.filter(student=student, started_at__lte=now - TIMER_KEPT).delete()
    return FocusTimer.objects.get_or_create(student=student, defaults={"minutes": minutes, "started_at": now})[0]


@transaction.atomic
def log_focus(student):
    """Add the focus time to the day it started and remove the timer. Returns the seconds of the session,
    0 when there is no timer (a repeated request)."""
    timer = focus_timer(student)
    if not timer:
        return 0
    date = timezone.localdate(timer.started_at)
    day = lock_day(student, date)  # the day first, the same order as heartbeat
    timer = FocusTimer.objects.filter(pk=timer.pk).first()
    if not timer:
        return 0
    seconds = min(int((timezone.now() - timer.started_at).total_seconds()), timer.minutes * 60)
    timer.delete()
    record_activity(student, focus_seconds=within_day_limit(day, seconds - timer.counted_seconds), date=date)
    return seconds


# ---- Streak and calendar ----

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


def catch_up(days, today):
    """The last study day of a student who missed at least one since, else None. days = {date: DailyActivity}.
    None again as soon as they study today, and on Fridays."""
    def studied(day):
        return day.questions_answered > 0 or day.study_minutes >= REAL_STUDY_MINUTES

    last = max((date for date, day in days.items() if studied(day)), default=None)
    if last is None or today.weekday() == FRIDAY or last >= study_day_before(today):
        return None
    return {"last_studied": last}


def students_per_day(days):
    """How many students studied on each of the last days, oldest first. For the admin."""
    today = timezone.localdate()
    first = today - timedelta(days=days - 1)
    counts = dict(
        DailyActivity.objects.filter(date__range=(first, today)).annotate(study=STUDY_SECONDS)
        .filter(Q(questions_answered__gt=0) | Q(study__gte=REAL_STUDY_MINUTES * 60))
        .values_list("date").annotate(Count("student")).order_by())
    return [{"date": d, "students": counts.get(d, 0)} for d in (first + timedelta(days=i) for i in range(days))]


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


# ---- Badges ----

# (what is counted, how much is needed, name). Read from the saved activity, so there is nothing to keep in step.
BADGES = [
    ("questions", 10, "First ten"), ("questions", 100, "Century"), ("questions", 1000, "Thousand club"),
    ("study", 1, "First hour"), ("study", 10, "Ten hours"), ("study", 100, "Hundred hours"),
    ("streak", 3, "Warming up"), ("streak", 6, "Full week"), ("streak", 30, "On fire"),
    ("exams", 1, "First exam"), ("exams", 5, "Regular"), ("exams", 20, "Exam pro"),
]


def badges(student, best_streak):
    total = DailyActivity.objects.filter(student=student).aggregate(
        questions=Sum("questions_answered"), seconds=Sum(STUDY_SECONDS))
    values = {
        "questions": total["questions"] or 0,
        "study": (total["seconds"] or 0) // 3600,
        "streak": best_streak,
        "exams": student.exam_attempts.filter(counted_at__isnull=False).count(),
    }
    return [{"metric": metric, "target": target, "name": name, "value": min(values[metric], target),
             "earned": values[metric] >= target} for metric, target, name in BADGES]


# ---- Practice ----

def practice_questions(batch):
    """The MCQs a student of this batch may practise. Questions of an exam that is not over yet are left out,
    because practice shows the answers."""
    if not batch or batch.level not in ENABLED_LEVELS:
        return Question.objects.none()
    return (Question.objects.filter(level=batch.level, version=batch.version, type=Question.Type.MCQ)
            .exclude(exam_uses__exam__in=open_exam_ids()))


def cq_questions(batch):
    """The CQs a student of this batch may read, with the model answers. They are never in an online exam."""
    if not batch or batch.level not in ENABLED_LEVELS:
        return Question.objects.none()
    return Question.objects.filter(level=batch.level, version=batch.version, type=Question.Type.CQ)


def not_in_open_exam(rows):
    """rows = Mistake or Bookmark. Left out until the exam is over, because these lists show the answers."""
    return rows.exclude(question__exam_uses__exam__in=open_exam_ids())


def answered_ids(student, question_ids):
    """Which of these questions the student has answered in practice or had in an exam that is over."""
    practised = PracticeAnswer.objects.filter(practice_set__student=student, question__in=question_ids, answered_at__isnull=False)
    examined = (ExamQuestion.objects.filter(exam__attempts__student=student, question__in=question_ids)
                .exclude(exam__in=open_exam_ids()))
    return {*practised.values_list("question_id", flat=True), *examined.values_list("question_id", flat=True)}


def new_first(questions, student):
    """Questions this student has not answered yet come first, in random order."""
    answered = PracticeAnswer.objects.filter(practice_set__student=student, question=OuterRef("pk"), answered_at__isnull=False)
    return questions.order_by(Exists(answered), "?")


@transaction.atomic
def start_set(student, questions):
    """Save a set with the first SET_SIZE questions. Returns (set, questions)."""
    questions = list(questions.select_related("subject").prefetch_related("options")[:SET_SIZE])
    if not questions:
        return None, []
    practice_set = PracticeSet.objects.create(student=student)
    PracticeAnswer.objects.bulk_create([PracticeAnswer(practice_set=practice_set, question=q) for q in questions])
    return practice_set, questions


def correct_answer(question):
    label = next((o.label for o in question.options.all() if o.is_correct), None)
    return {"correct_option": label, "explanation": question.explanation}


@transaction.atomic
def save_answer(answer, option, seconds):
    """Check one answer, save it and count it everywhere. Only the first answer to a question of a set counts."""
    student, question, now = answer.practice_set.student, answer.question, timezone.now()
    is_correct = option == correct_answer(question)["correct_option"]
    # The time of a whole set can never be more than the time since the set was started
    counted = answer.practice_set.answers.aggregate(total=Sum("seconds"))["total"]
    left = int((now - answer.practice_set.created_at).total_seconds()) - counted
    seconds = max(0, min(seconds, MAX_ANSWER_SECONDS, left))

    # The database lets only one request fill the empty row, so a double tap or a repeated request adds nothing
    first = PracticeAnswer.objects.filter(pk=answer.pk, answered_at__isnull=True).update(
        chosen=option, is_correct=is_correct, seconds=seconds, answered_at=now)
    if first:
        Question.objects.filter(pk=question.pk).update(attempts=F("attempts") + 1, correct=F("correct") + int(is_correct))
        if is_correct:
            Mistake.objects.filter(student=student, question=question).delete()
        else:
            Mistake.objects.update_or_create(student=student, question=question, defaults={"wrong_at": now})
        record_activity(student, questions_answered=1, questions_correct=int(is_correct), practice_seconds=seconds)
    answer.refresh_from_db(fields=["chosen", "is_correct"])
    return answer
