"""Exams, results and leaderboard for students. Nothing here sends a correct answer, a mark or a rank of an exam that
is not over, or a model answer before the student has marks; services.py has the rules."""
from django.db.models import Count, Prefetch, Q, Sum
from django.http import Http404, HttpResponse
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response

from accounts.permissions import IsStudent
from progress.services import correct_answer, saturday_of
from progress.views import batch_of, bookmarked_ids

from . import services
from .models import PAGES_PER_QUESTION, Exam, ExamAttempt, open_exam_ids
from .pdf import photos_to_pdf
from .serializers import PageSerializer, SaveAnswersSerializer

# shortcut: the lists show the newest 100 exams and 50 results, add pages when students have more than that
EXAM_LIMIT = 100
RESULT_LIMIT = 50


def my_exams(user, batch):
    """Published exams of the student's batch, and the ones they took before they moved to another batch."""
    mine = Q(attempts__student=user)
    if batch:
        mine |= Q(batches=batch)
    ids = Exam.objects.filter(mine, status=Exam.Status.PUBLISHED).values("id")
    return (Exam.objects.filter(id__in=ids).select_related("subject")
            .annotate(question_count=Count("exam_questions"), total_marks=Sum("exam_questions__marks"))
            .prefetch_related(Prefetch("attempts", ExamAttempt.objects.filter(student=user).annotate(page_count=Count("pages")), to_attr="mine"))
            .order_by("-start_at", "-id"))


def exam_data(exam):
    now = timezone.now()
    attempt = next(iter(exam.mine), None)
    # Who started a CQ exam has some minutes after the end to send the photos
    open_until = exam.closes_at if exam.is_cq and attempt else exam.end_at
    return {
        "id": exam.id, "type": exam.type, "title": exam.title, "kind": exam.kind, "subject": exam.subject.name,
        "start_at": exam.start_at, "end_at": exam.end_at, "duration_minutes": exam.duration_minutes,
        "question_count": exam.question_count, "total_marks": exam.total_marks,
        "status": "upcoming" if now < exam.start_at else "running" if now < open_until else "finished",
        "open_until": open_until, "photos_until": exam.closes_at if exam.is_cq else None,
        "page_count": attempt.page_count if attempt else 0, "page_limit": PAGES_PER_QUESTION * exam.question_count,
        "started": bool(attempt), "submitted": bool(attempt and attempt.submitted_at),
        "results_at": None if exam.is_cq else exam.closes_at,  # a CQ exam: when the teacher is done
        "has_result": bool(attempt) and now >= exam.closes_at and bool(attempt.marked_at or not exam.is_cq),
    }


def question_rows(attempt):
    """The questions as this student sees them in the exam. The correct option and the model answers are not in here."""
    chosen = {a.exam_question_id: a.chosen for a in attempt.answers.all()}
    rows = attempt.exam.exam_questions.select_related("question__subject").prefetch_related(
        "question__options", *(["question__parts"] if attempt.exam.is_cq else []))
    return [(row.question, {
        "id": row.question_id, "version": row.question.version, "subject": row.question.subject.name,
        "chapter": row.question.chapter, "text": row.question.text, "marks": row.marks,
        **({"parts": [{"label": p.label, "text": p.text, "marks": p.marks} for p in row.question.parts.all()]} if attempt.exam.is_cq else
           {"options": [{"id": o.label, "text": o.text} for o in options], "chosen": chosen.get(row.id)}),
    }) for row, options in services.in_order(attempt, rows)]


def exam_state(request, pk):
    """One exam as it is right now. `questions` is there only between starting and handing in."""
    exam = get_object_or_404(my_exams(request.user, batch_of(request.user)), pk=pk)
    data = exam_data(exam)
    taking = data["status"] == "running" and data["started"] and not data["submitted"]
    questions = [q for _, q in question_rows(exam.mine[0])] if taking else None
    pages = list(exam.mine[0].pages.values_list("id", flat=True)) if taking and exam.is_cq else []
    return Response({"now": timezone.now(), **data, "questions": questions, "pages": pages})


@api_view(["GET"])
@permission_classes([IsStudent])
def exams(request):
    """GET /api/student/exams/  -> upcoming, running and finished exams of the student's batch, newest first"""
    user, now = request.user, timezone.now()
    rows = my_exams(user, batch_of(user))[:EXAM_LIMIT]
    # Exams that ended before the student joined are left out, or they would look like missed ones
    return Response({"now": now, "exams": [exam_data(e) for e in rows if e.mine or e.end_at > user.date_joined]})


@api_view(["GET"])
@permission_classes([IsStudent])
def exam(request, pk):
    """GET /api/student/exams/{id}/  -> one exam, and its questions (without answers) while the student is taking it"""
    return exam_state(request, pk)


@api_view(["POST"])
@permission_classes([IsStudent])
def exam_start(request, pk):
    """POST /api/student/exams/{id}/start/  -> start, or go on after a refresh or on another device"""
    batch = batch_of(request.user)
    services.start(get_object_or_404(my_exams(request.user, batch), pk=pk), request.user, batch)
    return exam_state(request, pk)


def started_exam(request, pk):
    return get_object_or_404(Exam, pk=pk, status=Exam.Status.PUBLISHED, attempts__student=request.user)


@api_view(["PUT"])
@permission_classes([IsStudent])
def exam_answers(request, pk):
    """PUT /api/student/exams/{id}/answers/  {answers: [{question, option}]}  -> saved, or 409 when it is too late.
    The last answer to a question wins. The reply does not say if it is right."""
    serializer = SaveAnswersSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    picks = {a["question"]: a["option"] for a in serializer.validated_data["answers"]}
    if services.save_answers(started_exam(request, pk), request.user, picks):
        raise ValidationError({"answers": ["Choose one of the options of a question in this exam."]})
    return Response({"now": timezone.now()})


@api_view(["POST"])
@permission_classes([IsStudent])
def exam_submit(request, pk):
    """POST /api/student/exams/{id}/submit/  {auto: true if the time is up}  -> hand in. Sent again, it changes nothing."""
    services.submit(started_exam(request, pk), request.user, auto=request.data.get("auto") is True)
    return exam_state(request, pk)


@api_view(["POST"])
@permission_classes([IsStudent])
def exam_pages(request, pk):
    """POST /api/student/exams/{id}/pages/  {image: "<base64 JPEG>"}  -> add a photo of the paper, or 409 when it is too late"""
    exam = started_exam(request, pk)
    serializer = PageSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    services.add_page(exam, request.user, serializer.validated_data["photo"])
    return exam_state(request, pk)


@api_view(["DELETE"])
@permission_classes([IsStudent])
def exam_page(request, pk, page_id):
    """DELETE /api/student/exams/{id}/pages/{page id}/  -> take a photo out again"""
    services.remove_page(started_exam(request, pk), request.user, page_id)
    return exam_state(request, pk)


def answer_pdf(attempt):
    """All photos of one attempt as one PDF. No name in it: the page around it says whose it is."""
    photos = [bytes(p) for p in attempt.pages.values_list("photo", flat=True)]
    if not photos:
        raise Http404
    return HttpResponse(photos_to_pdf(photos), content_type="application/pdf", headers={"Cache-Control": "no-store"})


@api_view(["GET"])
@permission_classes([IsStudent])
def exam_pdf(request, pk):
    """GET /api/student/exams/{id}/pdf/  -> the student's own photos as one PDF"""
    return answer_pdf(get_object_or_404(ExamAttempt, exam=pk, student=request.user))


def result_data(attempt):
    """A CQ exam has no rank: the marks of the others may still come."""
    exam = attempt.exam
    return {"id": exam.id, "type": exam.type, "title": exam.title, "kind": exam.kind, "subject": exam.subject.name, "start_at": exam.start_at,
            "score": attempt.score, "total_marks": attempt.total_marks, "rank": None if exam.is_cq else attempt.rank, "takers": attempt.takers}


@api_view(["GET"])
@permission_classes([IsStudent])
def results(request):
    """GET /api/student/results/  -> marks and rank in batch of the finished exams, newest first"""
    services.count_finished_exams(request.user)
    return Response([result_data(a) for a in services.finished_attempts(request.user)[:RESULT_LIMIT]])


def cq_result_rows(attempt, hidden):
    given = {(m.exam_question.question_id, m.part): m.marks for m in attempt.cq_marks.select_related("exam_question")}
    rows = question_rows(attempt)
    for question, data in rows:
        answers = {p.label: p.model_answer for p in question.parts.all()}
        for part in data["parts"]:
            part["given"] = given.get((question.id, part["label"]))
            part["model_answer"] = None if question.id in hidden else answers[part["label"]]
    return [data for _, data in rows]


@api_view(["GET"])
@permission_classes([IsStudent])
def result(request, pk):
    """GET /api/student/results/{exam id}/  -> marks, rank and every question with the correct answer, or for a CQ exam
    the marks and the model answer of every part.
    `answer` is null while the same question is in another exam that is not over."""
    services.count_finished_exams(request.user)
    attempt = get_object_or_404(services.finished_attempts(request.user), exam=pk)
    bookmarked = bookmarked_ids(request.user)
    hidden = set(Exam.objects.filter(id__in=open_exam_ids()).values_list("exam_questions__question", flat=True))
    if attempt.exam.is_cq:
        return Response({**result_data(attempt), "batch": attempt.batch.name, "page_count": attempt.pages.count(),
                         "questions": cq_result_rows(attempt, hidden)})
    is_correct = {a.exam_question.question_id: a.is_correct
                  for a in attempt.answers.select_related("exam_question")}
    return Response({
        **result_data(attempt),
        "batch": attempt.batch.name,
        "correct": sum(is_correct.values()),
        "wrong": len(is_correct) - sum(is_correct.values()),
        "unanswered": attempt.exam.exam_questions.count() - len(is_correct),
        "questions": [{**data, "bookmarked": question.id in bookmarked,
                       "answer": None if question.id in hidden else
                       {"is_correct": is_correct.get(question.id, False), **correct_answer(question)}}
                      for question, data in question_rows(attempt)],
    })


@api_view(["GET"])
@permission_classes([IsStudent])
def leaderboard(request):
    """GET /api/student/leaderboard/?period=daily|weekly|monthly  -> today, this week (from Saturday), this month"""
    today = timezone.localdate()
    starts = {"daily": today, "weekly": saturday_of(today), "monthly": today.replace(day=1)}
    period = request.query_params.get("period", "weekly")
    if period not in starts:
        raise ValidationError({"period": ["Choose daily, weekly or monthly."]})
    batch = batch_of(request.user)
    rows, me = services.leaderboard(request.user, batch, starts[period], today) if batch else ([], None)
    return Response({"period": period, "from": starts[period], "to": today, "rows": rows, "me": me})
