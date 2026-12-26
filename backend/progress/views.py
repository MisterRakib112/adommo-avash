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
from exams.models import LONGEST_EXAM, Exam, open_exam_ids
from exams.services import count_finished_exams
from questions.models import ENABLED_LEVELS, Question
from routine.views import published_sessions_for
from videos.services import continue_watching, videos_for

from . import services
from .models import Bookmark, DailyActivity, FocusTimer, Mistake, PracticeAnswer, StudentGoal
from .serializers import (ActivityDaySerializer, AnswerSerializer, CqSerializer, FocusTimerSerializer, HeartbeatSerializer,
                          NewSetSerializer, PracticeQuestionSerializer, SavedQuestionSerializer, StudentGoalSerializer)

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
    count_finished_exams(user)

    exams = []
    if batch:  # also the one running now, until the student has handed it in
        exams = (Exam.objects.filter(batches=batch, status=Exam.Status.PUBLISHED, start_at__gt=now - LONGEST_EXAM)
                 .exclude(attempts__in=user.exam_attempts.filter(submitted_at__isnull=False))
                 .select_related("subject").order_by("start_at"))
        exams = [e for e in exams if e.end_at > now][:3]

    rows = DailyActivity.objects.filter(student=user, date__gte=services.heatmap_start(today), date__lte=today)
    days = {row.date: row for row in rows}
    current = days.get(today) or DailyActivity(student=user, date=today)
    streak = services.streak(user)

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
        "streak": streak,
        "catch_up": services.catch_up(days, today),
        "badge_count": sum(b["earned"] for b in services.badges(user, streak["best"])),
        "heatmap": services.heatmap(days, today),
        # No video ring for students who have no videos yet
        "enabled_metrics": ENABLED_METRICS + (["video"] if videos_for(batch).exists() else []),
        "continue_video": continue_watching(user, batch),
    })


@api_view(["GET"])
@permission_classes([IsStudent])
def activity(request):
    """GET /api/student/activity/?days=7|30  -> one row per day, oldest first, with zeros for empty days"""
    count = request.query_params.get("days", "7")
    if count not in ("7", "30"):
        raise ValidationError({"days": ["Choose 7 or 30."]})
    count_finished_exams(request.user)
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


@api_view(["POST"])
@permission_classes([IsStudent])
def heartbeat(request):
    """POST /api/student/heartbeat/  {seconds}  -> {date, studyMinutes, goalMet} of today"""
    serializer = HeartbeatSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    day = services.heartbeat(request.user, serializer.validated_data["seconds"])
    return Response({"date": day.date, "study_minutes": day.study_minutes, "goal_met": day.goal_met})


def focus_state(user, **extra):
    timer = services.focus_timer(user)
    today = DailyActivity.objects.filter(student=user, date=timezone.localdate()).first()
    return Response({"now": timezone.now(), "timer": FocusTimerSerializer(timer).data if timer else None,
                     "focus_minutes_today": today.focus_minutes if today else 0, **extra})


@api_view(["GET", "POST", "DELETE"])
@permission_classes([IsStudent])
def focus(request):
    """GET /api/student/focus/, POST {minutes} starts a timer, DELETE throws it away. The server keeps the time."""
    if request.method == "POST":
        serializer = FocusTimerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.start_focus(request.user, serializer.validated_data["minutes"])
    elif request.method == "DELETE":
        FocusTimer.objects.filter(student=request.user).delete()
    return focus_state(request.user)


@api_view(["POST"])
@permission_classes([IsStudent])
def focus_log(request):
    """POST /api/student/focus/log/  -> adds the time so far to the study time and stops the timer"""
    seconds = services.log_focus(request.user)
    return focus_state(request.user, logged_minutes=seconds // 60)


@api_view(["GET"])
@permission_classes([IsStudent])
def badges(request):
    """GET /api/student/badges/  -> every badge with {metric, name, target, value, earned}"""
    count_finished_exams(request.user)
    return Response(services.badges(request.user, services.streak(request.user)["best"]))


# shortcut: the lists show the newest 100 questions, add pages when students have more than that
LIST_LIMIT = 100


def batch_of(user):
    profile = StudentProfile.objects.select_related("batch").filter(user=user).first()
    return profile.batch if profile else None


def bookmarked_ids(user):
    return set(Bookmark.objects.filter(student=user).values_list("question_id", flat=True))


def chapter_menu(batch, questions):
    """The subjects of the batch's level, each with its chapters and how many of these questions they have"""
    chapters = {}
    for row in questions.order_by("chapter").values("subject_id", "chapter").annotate(count=Count("id")):
        chapters.setdefault(row["subject_id"], []).append({"name": row["chapter"], "question_count": row["count"]})
    is_open = bool(batch) and batch.level in ENABLED_LEVELS
    subjects = Subject.objects.filter(**{f"for_{batch.level}": True}) if is_open else []
    return {
        "level": batch.level if batch else None,
        "is_open": is_open,
        "subjects": [{"id": s.id, "name": s.name, "chapters": chapters.get(s.id, [])} for s in subjects],
    }


@api_view(["GET"])
@permission_classes([IsStudent])
def cq(request):
    """GET /api/student/cq/  -> the subjects and chapters with creative questions"""
    batch = batch_of(request.user)
    return Response(chapter_menu(batch, services.cq_questions(batch)))


@api_view(["GET"])
@permission_classes([IsStudent])
def cq_chapter(request):
    """GET /api/student/cq/questions/?subject={id}&chapter=..  -> the newest creative questions of one chapter"""
    subject, chapter = request.query_params.get("subject", ""), request.query_params.get("chapter")
    if not subject.isdecimal() or not chapter:
        raise ValidationError({"detail": "Choose a subject and a chapter."})
    rows = services.cq_questions(batch_of(request.user)).filter(subject=subject, chapter=chapter)
    questions = rows.select_related("subject").prefetch_related("parts")[:LIST_LIMIT]
    return Response({"count": rows.count(), "questions": CqSerializer(questions, many=True).data})


@api_view(["GET"])
@permission_classes([IsStudent])
def practice(request):
    """GET /api/student/practice/  -> the subjects and chapters this student can practise"""
    count_finished_exams(request.user)
    batch = batch_of(request.user)
    return Response({
        **chapter_menu(batch, services.practice_questions(batch)),
        "mistake_count": services.not_in_open_exam(Mistake.objects.filter(student=request.user)).count(),
        "bookmark_count": services.not_in_open_exam(Bookmark.objects.filter(student=request.user)).count(),
    })


@api_view(["POST"])
@permission_classes([IsStudent])
def practice_sets(request):
    """POST /api/student/practice/sets/  {subject, chapter} or {source: "mistakes" | "bookmarks"}
    -> a new set of up to 10 questions, without the answers"""
    serializer = NewSetSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data, user = serializer.validated_data, request.user
    count_finished_exams(user)
    if data["source"] == "chapter":
        questions = services.new_first(
            services.practice_questions(batch_of(user)).filter(subject=data.get("subject"), chapter=data.get("chapter")), user)
        empty = "There are no questions in this chapter yet. Try another one."
    elif data["source"] == "mistakes":  # the ones waiting longest first
        questions = (Question.objects.filter(mistake__student=user).exclude(exam_uses__exam__in=open_exam_ids())
                     .order_by("mistake__wrong_at"))
        empty = "Your mistake book is empty."
    else:
        questions = services.new_first(Question.objects.filter(bookmark__student=user).exclude(exam_uses__exam__in=open_exam_ids()), user)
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
    if answer.question.exam_uses.filter(exam__in=open_exam_ids()).exists():  # put in an exam after the set was made
        raise ValidationError({"detail": "This question is not available right now. End this set and start a new one."})
    answer = services.save_answer(answer, data["option"], data["seconds"])
    return Response({"is_correct": answer.is_correct, "chosen": answer.chosen, **services.correct_answer(answer.question)})


def saved_questions(user, rows):
    """rows = Mistake or Bookmark, newest first"""
    rows = services.not_in_open_exam(rows)
    questions = [r.question for r in rows.select_related("question__subject").prefetch_related("question__options")[:LIST_LIMIT]]
    context = {"bookmarked": bookmarked_ids(user), "answered": services.answered_ids(user, [q.id for q in questions])}
    return Response({"count": rows.count(), "questions": SavedQuestionSerializer(questions, many=True, context=context).data})


@api_view(["GET"])
@permission_classes([IsStudent])
def mistakes(request):
    """GET /api/student/mistakes/  -> questions whose last answer was wrong, with the correct answer"""
    count_finished_exams(request.user)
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
    given = PracticeAnswer.objects.filter(practice_set__student=request.user, question=question_id)
    if not given.exists() and not services.answered_ids(request.user, [question_id]):
        raise NotFound("This question is not in your practice or your finished exams.")
    Bookmark.objects.get_or_create(student=request.user, question_id=question_id)
    return Response({"bookmarked": True})
