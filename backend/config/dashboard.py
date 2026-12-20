from datetime import timedelta

from django.db.models import Count, Min
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response

from accounts.models import User
from availability.models import AvailabilityRequest, AvailabilityResponse
from doubts.models import Doubt
from exams.models import GRACE, LONGEST_EXAM, Exam
from progress.services import students_per_day
from questions.models import Question
from routine.models import RoutinePublication
from routine.views import current_snapshot, published_sessions_for, unpublished_changes

# Python: Monday=0 ... Sunday=6. Friday (4) is the weekly holiday.
WEEKDAY_TO_DAY = {5: "sat", 6: "sun", 0: "mon", 1: "tue", 2: "wed", 3: "thu"}


def waiting_for_admin(now, teachers):
    """Counts of what the admin can act on. The page leaves out everything that is 0."""
    doubts = Doubt.objects.filter(answered_at=None).aggregate(count=Count("id"), oldest=Min("created_at"))
    requests = AvailabilityRequest.objects.filter(status="open").count()
    replies = AvailabilityResponse.objects.filter(request__status="open", teacher__is_active=True).count()
    return {
        "routine_changed": unpublished_changes(current_snapshot(), RoutinePublication.objects.first()),
        "questions": doubts["count"],
        "oldest_question_at": doubts["oldest"],
        "availability_requests": requests,
        "missing_replies": max(0, requests * teachers - replies),
        "draft_exams": Exam.objects.filter(status="draft", start_at__range=(now, now + timedelta(days=7))).count(),
    }


def next_exams(now):
    """The next 4 published exams, the ones going on now included."""
    exams = (Exam.objects.filter(status="published", start_at__gt=now - LONGEST_EXAM - GRACE)
             .select_related("subject").prefetch_related("batches").order_by("start_at"))
    return [
        {"id": e.id, "title": e.title, "subject": e.subject.name, "batches": [b.name for b in e.batches.all()],
         "start_at": e.start_at, "end_at": e.end_at}
        for e in exams if e.end_at > now
    ][:4]


@api_view(["GET"])
def dashboard(request):
    """GET /api/dashboard/  -> numbers for the dashboard cards + today's classes for this user"""
    user = request.user
    today = WEEKDAY_TO_DAY.get(timezone.localdate().weekday())
    _, sessions = published_sessions_for(user)
    today_classes = sorted((s for s in sessions if s["day"] == today), key=lambda s: s["start_time"])
    now = timezone.now()
    extra = {}

    if user.role == "admin":
        teachers = User.objects.filter(role="teacher", is_active=True).count()
        extra = {
            "waiting": waiting_for_admin(now, teachers),
            "next_exams": next_exams(now),
            "students_per_day": students_per_day(14),
        }
        stats = [
            {"label": "Active students", "value": User.objects.filter(role="student", is_active=True).count()},
            {"label": "Teachers", "value": teachers},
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

    return Response({"date": timezone.localdate(), "today": today, "stats": stats, "today_classes": today_classes, **extra})
