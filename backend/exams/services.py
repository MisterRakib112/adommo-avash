"""The rules for taking an exam, marks, ranks and the leaderboard.

- One try per exam. The server keeps the time: an exam ends at start_at + duration_minutes for everyone.
- Answers are saved one by one, so an attempt that was never handed in counts with what was saved.
- Nothing about right or wrong leaves the server before Exam.closes_at (the end + GRACE, see models.py).
- Render's free plan has no background worker. Marks and ranks are read straight from the attempts, so they are
  right without one. Activity, mistake book and question numbers are added by count_finished_exams, which the
  student pages call before they show anything.
- A CQ exam is written on paper. The student sends photos until closes_at (the end + UPLOAD_TIME); photos that were sent but
  not handed in count too. A teacher can mark a paper once it is handed in, the others after closes_at. The student gets the
  result when there are marks and closes_at has passed. CQ marks have no rank
  and are not on the leaderboard, because they come in one by one.
"""
import random
import re
from contextlib import contextmanager

from django.db import transaction
from django.db.models import Case, Count, F, IntegerField, OuterRef, Subquery, Sum, Value, When
from django.db.models.functions import Coalesce, Length
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import APIException, ValidationError

from doubts.models import Doubt
from notifications.models import notify
from progress.models import Mistake
from progress.services import record_activity
from questions.models import Question

from .models import PAGES_PER_QUESTION, AnswerPage, CqMark, Exam, ExamAnswer, ExamAttempt, ExamQuestion, open_exam_ids

COUNT_LIMIT = 20  # attempts counted in one request, so no student waits long for the others
LEADERBOARD_SIZE = 10


class ExamClosed(APIException):
    """409: the exam is not open for this. The website then loads the exam again."""

    status_code = status.HTTP_409_CONFLICT


def photo_mb():
    """How much of the database the photos of CQ papers and of questions to teachers fill."""
    return sum(model.objects.aggregate(size=Sum(Length("photo")))["size"] or 0 for model in (AnswerPage, Doubt)) / 1024 ** 2


# ---- Taking an exam ----

def start(exam, student, batch):
    """Start the one try, or go on with it."""
    now = timezone.now()
    if now < exam.start_at:
        raise ExamClosed("This exam has not started yet.")
    if now >= exam.end_at:
        raise ExamClosed("This exam is over.")
    ExamAttempt.objects.get_or_create(exam=exam, student=student, defaults={"batch": batch, "started_at": now})


def locked_attempt(exam, student):
    """Two requests for one attempt wait for each other, so saving and handing in never mix."""
    return ExamAttempt.objects.select_for_update().get(exam=exam, student=student)


@transaction.atomic
def save_answers(exam, student, picks):
    """picks = {question id: option label}. Returns the ids that do not fit the exam; then nothing is saved."""
    attempt = locked_attempt(exam, student)
    if attempt.submitted_at:
        raise ExamClosed("You have already handed in this exam.")
    if timezone.now() >= exam.closes_at:
        raise ExamClosed("The time is up. The answers saved before the end are counted.")
    rows = {r.question_id: r for r in exam.exam_questions.filter(question__in=picks).prefetch_related("question__options")}
    answers, bad = [], []
    for question_id, label in picks.items():
        row = rows.get(question_id)
        option = row and next((o for o in row.question.options.all() if o.label == label), None)
        if option:
            answers.append(ExamAnswer(attempt=attempt, exam_question=row, chosen=label, is_correct=option.is_correct))
        else:
            bad.append(question_id)
    if bad:
        return bad
    ExamAnswer.objects.bulk_create(answers, update_conflicts=True, unique_fields=["attempt", "exam_question"],
                                   update_fields=["chosen", "is_correct"])
    attempt.score = attempt.answers.filter(is_correct=True).aggregate(total=Sum("exam_question__marks"))["total"] or 0
    attempt.last_saved_at = timezone.now()
    attempt.save(update_fields=["score", "last_saved_at"])
    return []


@transaction.atomic
def submit(exam, student, auto=False):
    """Hand in. Doing it again, or after the end, changes nothing. auto = the timer of the website reached zero;
    when that is too early (the phone's clock was changed), the exam goes on."""
    attempt = locked_attempt(exam, student)
    now = timezone.now()
    if auto and now < exam.end_at:
        return
    if not attempt.submitted_at and now < exam.closes_at:
        if exam.is_cq and not attempt.pages.exists():
            raise ValidationError({"detail": "Add the photos of your answers first."})
        attempt.submitted_at = min(now, exam.end_at)
        attempt.save(update_fields=["submitted_at"])


def open_paper(exam, student):
    """The locked attempt of a CQ exam, while photos can still be added or removed."""
    attempt = locked_attempt(exam, student)
    if not exam.is_cq:
        raise ExamClosed("This exam takes no photos.")
    if attempt.submitted_at:
        raise ExamClosed("You have already handed in this exam.")
    if timezone.now() >= exam.closes_at:
        raise ExamClosed("The time for photos is over. The photos sent before that are counted.")
    return attempt


@transaction.atomic
def add_page(exam, student, photo):
    attempt = open_paper(exam, student)
    if attempt.pages.filter(photo=photo).exists():  # sent again because the reply got lost
        return
    limit = PAGES_PER_QUESTION * exam.exam_questions.count()
    if attempt.pages.count() >= limit:
        raise ValidationError({"image": [f"You can send {limit} photos in this exam. Remove one first."]})
    AnswerPage.objects.create(attempt=attempt, photo=photo)
    attempt.last_saved_at = timezone.now()
    attempt.save(update_fields=["last_saved_at"])


@transaction.atomic
def remove_page(exam, student, page_id):
    open_paper(exam, student).pages.filter(id=page_id).delete()


def in_order(attempt, rows):
    """[(exam question, its options)] in this student's order. The attempt's id is the seed, so a refresh, another
    device and the result show the same order."""
    rows = list(rows)
    if attempt.exam.shuffle_questions and not attempt.exam.is_cq:  # CQ: students write the question numbers on paper
        random.Random(f"{attempt.id}").shuffle(rows)
    ordered = []
    for row in rows:
        options = list(row.question.options.all())
        if attempt.exam.shuffle_options:
            random.Random(f"{attempt.id}-{row.id}").shuffle(options)
        ordered.append((row, options))
    return ordered


# ---- Marking a CQ exam ----

@transaction.atomic
def give_marks(attempt, marks, teacher):
    """marks = {(question id, part label): marks}, for every part. Giving marks again replaces them. The student is told
    the first time."""
    attempt = ExamAttempt.objects.select_for_update().get(pk=attempt.pk)
    exam = attempt.exam
    closed = timezone.now() >= exam.closes_at
    if not attempt.submitted_at and not closed:
        raise ExamClosed("This student has not handed in yet.")
    parts = {(row.question_id, part.label): (row, part.marks)
             for row in exam.exam_questions.prefetch_related("question__parts") for part in row.question.parts.all()}
    if set(marks) != set(parts):
        raise ValidationError({"marks": ["Give marks for every part of every question, 0 if there is no answer."]})
    for key, given in marks.items():
        row, full = parts[key]
        if given > full:
            raise ValidationError({"marks": [f"Question {row.order}, part {key[1]} has {full} marks at most."]})
    attempt.cq_marks.all().delete()
    CqMark.objects.bulk_create([CqMark(attempt=attempt, exam_question=parts[key][0], part=key[1], marks=given)
                                for key, given in marks.items()])
    first_time = not attempt.marked_at
    attempt.score, attempt.marked_at, attempt.marked_by = sum(marks.values()), timezone.now(), teacher
    attempt.save(update_fields=["score", "marked_at", "marked_by"])
    if first_time:
        when = "" if closed else f" from {timezone.localtime(exam.closes_at):%I:%M %p}, when the exam is over for everyone"
        notify([attempt.student], "Your CQ paper is marked", f"{exam.title}: see your marks for every part{when}.", f"/student/results/{exam.id}")


# ---- Correcting a question ----

@contextmanager
def regrading(question):
    """Every change to a question's options goes inside this. The answers saved in exams and their marks then follow the
    option that is correct now. The attempts are locked first, so an answer saved right now waits for the new options."""
    with transaction.atomic():
        attempts = ExamAttempt.objects.filter(exam__in=ExamQuestion.objects.filter(question=question).values("exam"))
        list(attempts.select_for_update().order_by("id").values_list("id"))
        yield
        if question.type == Question.Type.CQ:  # its marks come from a teacher, not from the options
            return
        right = list(question.options.filter(is_correct=True).values_list("label", flat=True))
        answers = ExamAnswer.objects.filter(exam_question__question=question)
        answers.filter(chosen__in=right).update(is_correct=True)
        answers.exclude(chosen__in=right).update(is_correct=False)
        marks = (ExamAnswer.objects.filter(attempt=OuterRef("pk"), is_correct=True).order_by().values("attempt")
                 .annotate(total=Sum("exam_question__marks")).values("total"))
        attempts.update(score=Coalesce(Subquery(marks), 0))


# ---- Counting a finished exam ----

def count_finished_exams(student):
    """Add finished attempts to activity, mistake book and question numbers: this student's first, then some of the
    others, so students who never come back are counted too."""
    waiting = (ExamAttempt.objects.filter(counted_at=None).exclude(exam__in=open_exam_ids())
               .select_related("exam", "student").prefetch_related("answers__exam_question")
               .order_by(Case(When(student=student, then=0), default=1), "id"))
    for attempt in waiting[:COUNT_LIMIT]:
        count_attempt(attempt)


@transaction.atomic
def count_attempt(attempt):
    """Counts for the Dhaka day the exam started on, also when the student comes back days later. Questions without
    an answer get 0 marks but are not counted as answered and do not go into the mistake book."""
    # The database lets only one request set the empty date, so an attempt is never counted twice
    if not ExamAttempt.objects.filter(pk=attempt.pk, counted_at=None).update(counted_at=timezone.now()):
        return
    exam, student = attempt.exam, attempt.student
    answers = {a.exam_question.question_id: a.is_correct for a in attempt.answers.all()}
    right = [q for q, is_correct in answers.items() if is_correct]
    if answers:
        # Always locked in the same order, so two requests cannot block each other
        list(Question.objects.select_for_update().filter(id__in=answers).order_by("id").values_list("id"))
        Question.objects.filter(id__in=answers).update(
            attempts=F("attempts") + 1, correct=F("correct") + Case(When(id__in=right, then=1), default=0))
        Mistake.objects.filter(student=student, question__in=right).delete()
        Mistake.objects.bulk_create(
            [Mistake(student=student, question_id=q, wrong_at=exam.end_at) for q, is_correct in answers.items() if not is_correct],
            update_conflicts=True, unique_fields=["student", "question"], update_fields=["wrong_at"])
    # Never handed in: the time until the last saved answer, because nobody knows what came after it
    stopped = attempt.submitted_at or min(attempt.last_saved_at or attempt.started_at, exam.end_at)
    record_activity(student, date=timezone.localdate(exam.start_at), questions_answered=len(answers),
                    questions_correct=len(right), exam_seconds=int((stopped - attempt.started_at).total_seconds()))


# ---- Results ----

def finished_attempts(student):
    """This student's attempts that are over, newest first, with rank, takers and total marks.
    Ties: equal marks share a rank and the next rank is skipped (1, 1, 3). Only students of the same batch who took
    the exam are ranked. A CQ exam is here once a teacher gave the marks."""
    same_batch = ExamAttempt.objects.filter(exam=OuterRef("exam"), batch=OuterRef("batch")).order_by().values("exam")
    count = lambda rows: Coalesce(Subquery(rows.annotate(n=Count("id")).values("n"), output_field=IntegerField()), 0)
    return (ExamAttempt.objects.filter(student=student).exclude(exam__in=open_exam_ids())
            .exclude(exam__type=Question.Type.CQ, marked_at=None)
            .select_related("exam__subject", "batch").order_by("-exam__start_at", "-id")
            .annotate(rank=count(same_batch.filter(score__gt=OuterRef("score"))) + Value(1), takers=count(same_batch),
                      total_marks=Subquery(Exam.objects.filter(pk=OuterRef("exam")).order_by()
                                           .annotate(n=Sum("exam_questions__marks")).values("n"))))


# ---- Leaderboard ----

# "Md. Rakib Khan" -> "Rakib". The same rule as firstName in components/student/StudentHome.jsx.
def first_name(name):
    return next((w for w in name.split() if not re.fullmatch(r"(md|mst|mr|mrs|ms|dr)\.?", w, re.IGNORECASE)), name)


def leaderboard(student, batch, first_day, last_day):
    """The marks of all finished MCQ exams that started in these days (Dhaka), added up, for active students of the same
    level and version, because they take the same kind of exams. Ties share a rank as in the results.
    Students without marks are not listed. Returns (the first rows, the row of this student or None)."""
    totals = (ExamAttempt.objects.exclude(exam__in=open_exam_ids())
              .filter(exam__type=Question.Type.MCQ, exam__level=batch.level, exam__version=batch.version, student__is_active=True,
                      exam__start_at__date__gte=first_day, exam__start_at__date__lte=last_day)
              .values("student_id", "student__name", "student__student_profile__batch__name")
              .annotate(marks=Sum("score"), exams=Count("id")).filter(marks__gt=0).order_by("-marks", "student__name"))
    rows = []
    for place, row in enumerate(totals, 1):
        rank = rows[-1]["rank"] if rows and rows[-1]["marks"] == row["marks"] else place
        rows.append({"rank": rank, "name": first_name(row["student__name"]),
                     "batch": row["student__student_profile__batch__name"], "marks": row["marks"],
                     "exams": row["exams"], "is_me": row["student_id"] == student.id})
    return rows[:LEADERBOARD_SIZE], next((r for r in rows if r["is_me"]), None)
