"""The rules for goals, streaks, study time and practice. All dates are Dhaka dates (settings.TIME_ZONE)."""
from datetime import timedelta

from django.db import transaction
from django.db.models import Exists, F, OuterRef, Sum
from django.utils import timezone

from exams.models import ExamQuestion, open_exam_ids
from questions.models import ENABLED_LEVELS, Question

from .models import DailyActivity, Mistake, PracticeAnswer, PracticeSet, StudentGoal

FRIDAY = 4
HEATMAP_WEEKS = 12
SET_SIZE = 10
MAX_ANSWER_SECONDS = 120  # a longer wait on one question is not study time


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


# ---- Practice ----

def practice_questions(batch):
    """The MCQs a student of this batch may practise. Questions of an exam that is not over yet are left out,
    because practice shows the answers."""
    if not batch or batch.level not in ENABLED_LEVELS:
        return Question.objects.none()
    return (Question.objects.filter(level=batch.level, version=batch.version, type=Question.Type.MCQ)
            .exclude(exam_uses__exam__in=open_exam_ids()))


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
