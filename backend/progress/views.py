from datetime import timedelta

from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from accounts.models import StudentProfile
from accounts.permissions import IsStudent
from exams.models import Exam
from routine.views import published_sessions_for

from . import services
from .models import DailyActivity, StudentGoal
from .serializers import ActivityDaySerializer, StudentGoalSerializer

# "video" joins when videos are built (phase 5)
ENABLED_METRICS = ["questions", "study"]


@api_view(["GET"])
@permission_classes([IsStudent])
def overview(request):
    """GET /api/student/overview/  -> everything on the student's home page, only their own data"""
    user = request.user
    now = timezone.localtime()
    today = now.date()
    profile = StudentProfile.objects.select_related("batch").filter(user=user).first()
    batch = profile.batch if profile else None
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
