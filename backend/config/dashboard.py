from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response

from accounts.models import User
from availability.models import AvailabilityRequest
from doubts.models import Doubt
from exams.models import Exam
from questions.models import Question
from routine.views import published_sessions_for

# Python: Monday=0 ... Sunday=6. Friday (4) is the weekly holiday.
WEEKDAY_TO_DAY = {5: "sat", 6: "sun", 0: "mon", 1: "tue", 2: "wed", 3: "thu"}


@api_view(["GET"])
def dashboard(request):
    """GET /api/dashboard/  -> numbers for the dashboard cards + today's classes for this user"""
    user = request.user
    today = WEEKDAY_TO_DAY.get(timezone.localdate().weekday())
    _, sessions = published_sessions_for(user)
    today_classes = sorted((s for s in sessions if s["day"] == today), key=lambda s: s["start_time"])
    now = timezone.now()

    if user.role == "admin":
        stats = [
            {"label": "Active students", "value": User.objects.filter(role="student", is_active=True).count()},
            {"label": "Teachers", "value": User.objects.filter(role="teacher", is_active=True).count()},
            {"label": "Classes today", "value": len(today_classes)},
            {"label": "Upcoming exams", "value": Exam.objects.filter(status="published", start_at__gt=now).count()},
            {"label": "Open availability requests", "value": AvailabilityRequest.objects.filter(status="open").count()},
            {"label": "Questions in bank", "value": Question.objects.count()},
        ]
    elif user.role == "teacher":
        open_requests = AvailabilityRequest.objects.filter(status="open")
        pending = open_requests.exclude(responses__teacher=user).count()
        stats = [
            {"label": "My classes today", "value": len(today_classes)},
            {"label": "Availability replies needed", "value": pending, "key": "pendingAvailability"},
            {"label": "Student questions to answer", "value": Doubt.objects.filter(subject__teachers__user=user, answered_at=None).count()},
            {"label": "My questions", "value": Question.objects.filter(created_by=user).count()},
            {"label": "My upcoming exams", "value": Exam.objects.filter(created_by=user, status="published", start_at__gt=now).count()},
        ]
    else:
        batch = user.student_profile.batch if hasattr(user, "student_profile") else None
        stats = [
            {"label": "Classes today", "value": len(today_classes)},
            {"label": "Upcoming exams", "value": Exam.objects.filter(batches=batch, status="published", start_at__gt=now).count()},
        ]

    return Response({"today": today, "stats": stats, "today_classes": today_classes})
