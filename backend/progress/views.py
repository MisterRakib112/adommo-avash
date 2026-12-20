from datetime import timedelta

from django.db.models import Count
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response

from academics.models import Subject
from accounts.models import StudentProfile
from accounts.permissions import IsStudent
from exams.models import Exam
from questions.models import ENABLED_LEVELS, Question
from routine.views import published_sessions_for

from . import services
from .models import Bookmark, DailyActivity, Mistake, PracticeAnswer, StudentGoal
from .serializers import (ActivityDaySerializer, AnswerSerializer, NewSetSerializer, PracticeQuestionSerializer,
                          SavedQuestionSerializer, StudentGoalSerializer)

# "video" joins when videos are built (phase 5)
ENABLED_METRICS = ["questions", "study"]


@api_view(["GET"])
@permission_classes([IsStudent])
def overview(request):
    """GET /api/student/overview/  -> everything on the student's home page, only their own data"""
    user = request.user
    now = timezone.localtime()
    today = now.date()
    batch = batch_of(user)
    _, sessions = published_sessions_for(user)

    exams = Exam.objects.none()
    if batch:
        exams = (Exam.objects.filter(batches=batch, status=Exam.Status.PUBLISHED, start_at__gt=now)
                 .select_related("subject").order_by("start_at")[:3])

    rows = DailyActivity.objects.filter(student=user, date__gte=services.heatmap_start(today), date__lte=today)
    days = {row.date: row for row in rows}
    current = days.get(today) or DailyActivity(student=user, date=today)

    return Response({
        "name": user.name,
        "batch_name": batch.name if batch else None,
        "next_class": services.next_class(sessions, now),
        "upcoming_exams": [{"id": e.id, "title": e.title, "subject": e.subject.name, "start_at": e.start_at,
                            "duration_minutes": e.duration_minutes} for e in exams],
        "today": {
            "date": today,
            "questions_answered": current.questions_answered,
            "questions_correct": current.questions_correct,
            "study_minutes": current.study_minutes,
            "video_minutes": current.video_seconds // 60,
            "goals": StudentGoalSerializer(services.goal_for(user)).data,
        },
        "week": services.week_strip(days, today),
        "streak": services.streak(user),
        "heatmap": services.heatmap(days, today),
        "enabled_metrics": ENABLED_METRICS,
    })


@api_view(["GET"])
@permission_classes([IsStudent])
def activity(request):
    """GET /api/student/activity/?days=7|30  -> one row per day, oldest first, with zeros for empty days"""
    count = request.query_params.get("days", "7")
    if count not in ("7", "30"):
        raise ValidationError({"days": ["Choose 7 or 30."]})
    today = timezone.localdate()
    start = today - timedelta(days=int(count) - 1)
    rows = {r.date: r for r in DailyActivity.objects.filter(student=request.user, date__gte=start, date__lte=today)}
    dates = (start + timedelta(days=i) for i in range(int(count)))
    return Response(ActivityDaySerializer([rows.get(d) or DailyActivity(date=d) for d in dates], many=True).data)


@api_view(["GET", "PUT"])
@permission_classes([IsStudent])
def goals(request):
    """GET PUT /api/student/goals/  {dailyQuestions, dailyStudyMinutes, dailyVideoMinutes}"""
    if request.method == "PUT":
        serializer = StudentGoalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        StudentGoal.objects.update_or_create(student=request.user, defaults=serializer.validated_data)
        services.refresh_goal_met(request.user)
    return Response(StudentGoalSerializer(services.goal_for(request.user)).data)


# shortcut: the lists show the newest 100 questions, add pages when students have more than that
LIST_LIMIT = 100


def batch_of(user):
    profile = StudentProfile.objects.select_related("batch").filter(user=user).first()
    return profile.batch if profile else None


def bookmarked_ids(user):
    return set(Bookmark.objects.filter(student=user).values_list("question_id", flat=True))


@api_view(["GET"])
@permission_classes([IsStudent])
def practice(request):
    """GET /api/student/practice/  -> the subjects and chapters this student can practise"""
    batch = batch_of(request.user)
    chapters = {}
    rows = services.practice_questions(batch).order_by("chapter").values("subject_id", "chapter").annotate(count=Count("id"))
    for row in rows:
        chapters.setdefault(row["subject_id"], []).append({"name": row["chapter"], "question_count": row["count"]})
    is_open = bool(batch) and batch.level in ENABLED_LEVELS
    subjects = Subject.objects.filter(**{f"for_{batch.level}": True}) if is_open else []
    return Response({
        "level": batch.level if batch else None,
        "is_open": is_open,
        "subjects": [{"id": s.id, "name": s.name, "chapters": chapters.get(s.id, [])} for s in subjects],
        "mistake_count": Mistake.objects.filter(student=request.user).count(),
        "bookmark_count": Bookmark.objects.filter(student=request.user).count(),
    })


@api_view(["POST"])
@permission_classes([IsStudent])
def practice_sets(request):
    """POST /api/student/practice/sets/  {subject, chapter} or {source: "mistakes" | "bookmarks"}
    -> a new set of up to 10 questions, without the answers"""
    serializer = NewSetSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data, user = serializer.validated_data, request.user
    if data["source"] == "chapter":
        questions = services.new_first(
            services.practice_questions(batch_of(user)).filter(subject=data.get("subject"), chapter=data.get("chapter")), user)
        empty = "There are no questions in this chapter yet. Try another one."
    elif data["source"] == "mistakes":  # the ones waiting longest first
        questions = Question.objects.filter(mistake__student=user).order_by("mistake__wrong_at")
        empty = "Your mistake book is empty."
    else:
        questions = services.new_first(Question.objects.filter(bookmark__student=user), user)
        empty = "You have no bookmarks yet."
    practice_set, questions = services.start_set(user, questions)
    if not practice_set:
        raise ValidationError({"detail": empty})
    context = {"bookmarked": bookmarked_ids(user)}
    return Response({"id": practice_set.id, "questions": PracticeQuestionSerializer(questions, many=True, context=context).data},
                    status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([IsStudent])
def practice_answer(request, pk):
    """POST /api/student/practice/sets/{id}/answer/  {question, option, seconds}
    -> {isCorrect, chosen, correctOption, explanation}. Sent again, it returns the first result and counts nothing."""
    serializer = AnswerSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    rows = PracticeAnswer.objects.select_related("practice_set__student", "question").prefetch_related("question__options")
    answer = get_object_or_404(rows, practice_set=pk, practice_set__student=request.user, question=data["question"])
    if data["option"] not in [o.label for o in answer.question.options.all()]:
        raise ValidationError({"option": ["Choose one of the options."]})
    answer = services.save_answer(answer, data["option"], data["seconds"])
    return Response({"is_correct": answer.is_correct, "chosen": answer.chosen, **services.correct_answer(answer.question)})


def saved_questions(user, rows):
    """rows = Mistake or Bookmark, newest first"""
    questions = [r.question for r in rows.select_related("question__subject").prefetch_related("question__options")[:LIST_LIMIT]]
    answered = PracticeAnswer.objects.filter(practice_set__student=user, question__in=questions, answered_at__isnull=False)
    context = {"bookmarked": bookmarked_ids(user), "answered": set(answered.values_list("question_id", flat=True))}
    return Response({"count": rows.count(), "questions": SavedQuestionSerializer(questions, many=True, context=context).data})


@api_view(["GET"])
@permission_classes([IsStudent])
def mistakes(request):
    """GET /api/student/mistakes/  -> questions whose last answer was wrong, with the correct answer"""
    return saved_questions(request.user, Mistake.objects.filter(student=request.user).order_by("-wrong_at"))


@api_view(["GET"])
@permission_classes([IsStudent])
def bookmarks(request):
    """GET /api/student/bookmarks/  -> the correct answer is included only for questions already answered"""
    return saved_questions(request.user, Bookmark.objects.filter(student=request.user).order_by("-created_at"))


@api_view(["PUT", "DELETE"])
@permission_classes([IsStudent])
def bookmark(request, question_id):
    """PUT DELETE /api/student/bookmarks/{question id}/  -> add, remove. Doing it twice is fine."""
    if request.method == "DELETE":
        Bookmark.objects.filter(student=request.user, question=question_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    # Only questions this student was given, so ids cannot be guessed to read the rest of the bank
    if not PracticeAnswer.objects.filter(practice_set__student=request.user, question=question_id).exists():
        raise NotFound("This question is not in your practice.")
    Bookmark.objects.get_or_create(student=request.user, question_id=question_id)
    return Response({"bookmarked": True})
