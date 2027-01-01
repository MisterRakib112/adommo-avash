"""CQ review: teachers and the admin read the students' papers and give the marks. services.py has the rules."""
from django.conf import settings
from django.db.models import Count, Prefetch, Q
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response

from accounts.models import User
from accounts.permissions import IsAdmin, IsAdminOrTeacher
from questions.models import Question

from . import ai, services
from .models import AnswerPage, Exam, ExamAttempt, open_exam_ids
from .serializers import GiveMarksSerializer
from .student_views import answer_pdf

EXAM_LIMIT = 100  # shortcut: the newest 100 CQ exams, add pages when there are more


def ready(attempt=""):
    """A paper can be marked once the student handed it in, or when the time for photos is over."""
    return Q(**{f"{attempt}submitted_at__isnull": False}) | ~Q(**{f"{attempt}exam__in": open_exam_ids()})


def exams_to_review(user):
    """CQ exams that have started. A teacher gets their own exams and all exams of the subjects they teach."""
    exams = Exam.objects.filter(type=Question.Type.CQ, status=Exam.Status.PUBLISHED, start_at__lte=timezone.now())
    if user.role == User.Role.TEACHER:
        mine = Exam.objects.filter(Q(created_by=user) | Q(subject__teachers__user=user)).values("id")
        exams = exams.filter(id__in=mine)
    return (exams.select_related("subject").prefetch_related("batches")
            .annotate(waiting=Count("attempts", ready("attempts__") & Q(attempts__marked_at=None, attempts__pages__isnull=False), distinct=True),
                      marked=Count("attempts", Q(attempts__marked_at__isnull=False), distinct=True),
                      photos=Count("attempts__pages", distinct=True)).order_by("-start_at", "-id"))


def exam_data(exam):
    return {"id": exam.id, "title": exam.title, "subject": exam.subject.name, "batches": [b.name for b in exam.batches.all()],
            "start_at": exam.start_at, "opens_at": exam.closes_at, "open": timezone.now() >= exam.closes_at,
            "waiting": exam.waiting, "marked": exam.marked, "photos": exam.photos}


@api_view(["GET"])
@permission_classes([IsAdminOrTeacher])
def exams(request):
    """GET /api/cq-review/  -> CQ exams, newest first, with how many papers wait for marks"""
    return Response([exam_data(e) for e in exams_to_review(request.user)[:EXAM_LIMIT]])


@api_view(["GET"])
@permission_classes([IsAdminOrTeacher])
def exam(request, pk):
    """GET /api/cq-review/{exam id}/  -> the questions with model answers, and every paper that can be marked"""
    return exam_state(request, pk)


def exam_state(request, pk):
    exam = get_object_or_404(exams_to_review(request.user), pk=pk)
    papers = (exam.attempts.filter(ready()).select_related("student", "batch", "marked_by").prefetch_related("cq_marks__exam_question", Prefetch("pages", AnswerPage.objects.defer("photo")))
              .annotate(page_count=Count("pages")).order_by("student__name", "id"))
    rows = exam.exam_questions.select_related("question").prefetch_related("question__parts")
    return Response({
        **exam_data(exam),
        "ai_ready": bool(settings.GROQ_API_KEY),
        "questions": [{"id": row.question_id, "version": row.question.version, "text": row.question.text,
                       "parts": [{"label": p.label, "text": p.text, "marks": p.marks, "model_answer": p.model_answer}
                                 for p in row.question.parts.all()]}
                      for row in rows],
        "papers": [{"id": a.id, "student": a.student.name, "batch": a.batch.name, "page_count": a.page_count,
                    "score": a.score, "marked_at": a.marked_at, "marked_by": a.marked_by.name if a.marked_by else "",
                    "marks": [{"question": m.exam_question.question_id, "part": m.part, "marks": m.marks} for m in a.cq_marks.all()],
                    "ai": ai.state(a.ai, [p.id for p in a.pages.all()], [row.question_id for row in rows])}
                   for a in papers],
    })


def paper(request, pk):
    return get_object_or_404(ExamAttempt, pk=pk, exam__in=exams_to_review(request.user).values("id"))


@api_view(["GET"])
@permission_classes([IsAdminOrTeacher])
def paper_pdf(request, pk):
    """GET /api/cq-review/papers/{id}/pdf/"""
    return answer_pdf(paper(request, pk))


@api_view(["PUT"])
@permission_classes([IsAdminOrTeacher])
def paper_marks(request, pk):
    """PUT /api/cq-review/papers/{id}/marks/  {marks: [{question, part, marks}]}  for every part -> the exam as above"""
    attempt = paper(request, pk)
    serializer = GiveMarksSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    marks = {(m["question"], m["part"]): m["marks"] for m in serializer.validated_data["marks"]}
    services.give_marks(attempt, marks, request.user)
    return exam_state(request, attempt.exam_id)


@api_view(["POST"])
@permission_classes([IsAdminOrTeacher])
def paper_ai(request, pk):
    """POST /api/cq-review/papers/{id}/ai/  -> let the AI do one step, see ai.py. The website sends this again until every
    photo is read and every question has a suggestion. `wait` = seconds to wait before that, when the limit of the minute is
    reached. This gives no marks: the teacher saves them with PUT .../marks/.
    {"again": true} forgets what the AI did with this paper and starts from the first photo."""
    attempt = paper(request, pk)
    if not settings.GROQ_API_KEY:
        raise ai.AiError("The AI is not set up. The admin can add GROQ_API_KEY on the server.")
    if not ExamAttempt.objects.filter(ready(), pk=pk).exists():
        raise services.ExamClosed("This student has not handed in yet.")
    pages = list(attempt.pages.values_list("id", flat=True))
    if not pages:
        raise ValidationError({"detail": "There are no photos to read."})
    if request.data.get("again") is True:
        attempt.ai = {}
        attempt.save(update_fields=["ai"])
    wait = 0
    try:
        ai.next_step(attempt)
    except ai.Busy as busy:
        wait = busy.seconds
    questions = list(attempt.exam.exam_questions.values_list("question_id", flat=True))
    return Response({**ai.state(attempt.ai, pages, questions), "wait": wait})


@api_view(["DELETE"])
@permission_classes([IsAdmin])
def photos(request, pk):
    """DELETE /api/cq-review/{exam id}/photos/  -> frees the space in the database. The marks stay."""
    found = get_object_or_404(exams_to_review(request.user), pk=pk)
    if found.waiting or timezone.now() < found.closes_at:
        raise ValidationError({"detail": "Give marks to every paper first."})
    AnswerPage.objects.filter(attempt__exam=found).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
