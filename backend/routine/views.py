from django.db import transaction
from rest_framework import viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from academics.models import Batch, Room, Subject
from accounts.models import User
from accounts.permissions import IsAdmin
from notifications.models import notify

from .models import ClassSession, RoutinePublication
from .serializers import ClassSessionSerializer


class ClassSessionViewSet(viewsets.ModelViewSet):
    """/api/routine/sessions/  The admin's working copy of the routine (admin only)."""

    serializer_class = ClassSessionSerializer
    permission_classes = [IsAdmin]
    queryset = ClassSession.objects.select_related("batch", "subject", "teacher", "room")


def current_snapshot():
    return ClassSessionSerializer(ClassSession.objects.select_related("batch", "subject", "teacher", "room"), many=True).data


def comparable(sessions):
    """Sessions as a sorted list of plain dicts, so two routines can be compared."""
    return sorted((dict(s) for s in sessions), key=lambda s: s["id"])


def unpublished_changes(draft, latest):
    """Is the draft different from what teachers and students see now?"""
    return comparable(draft) != comparable(latest.sessions if latest else [])


@api_view(["GET"])
@permission_classes([IsAdmin])
def routine_status(request):
    """GET /api/routine/status/  -> has the draft changed since the last publish?"""
    latest = RoutinePublication.objects.first()
    draft = current_snapshot()
    return Response({
        "published_at": latest.published_at if latest else None,
        "has_changes": latest is None or unpublished_changes(draft, latest),
        "session_count": len(draft),
    })


@api_view(["POST"])
@permission_classes([IsAdmin])
def publish_routine(request):
    """POST /api/routine/publish/  Freeze the draft and notify everyone."""
    sessions = current_snapshot()
    publication = RoutinePublication.objects.create(published_by=request.user, sessions=sessions)
    people = User.objects.filter(is_active=True, role__in=[User.Role.TEACHER, User.Role.STUDENT])
    notify(people, "New routine published", "Check your routine for this week.", "")
    return Response({"published_at": publication.published_at, "session_count": len(sessions), "notified": people.count()})


@api_view(["POST"])
@permission_classes([IsAdmin])
@transaction.atomic
def discard_changes(request):
    """POST /api/routine/discard/  Put the draft back to the last published routine."""
    latest = RoutinePublication.objects.first()
    if latest is None:
        return Response({"detail": "Nothing has been published yet."}, status=400)
    for key, model in (("batch", Batch), ("subject", Subject), ("teacher", User), ("room", Room)):
        names = {s[key]: s[f"{key}_name"] for s in latest.sessions}
        gone = names.keys() - set(model.objects.filter(id__in=names).values_list("id", flat=True))
        if gone:
            deleted = ", ".join(sorted(names[i] for i in gone))
            return Response({"detail": f"The published routine uses a {key} that was deleted: {deleted}. "
                                       "It cannot be put back. Change the classes yourself, then publish."}, status=400)
    ClassSession.objects.all().delete()
    ClassSession.objects.bulk_create([
        ClassSession(id=s["id"], day=s["day"], start_time=s["start_time"], end_time=s["end_time"],
                     batch_id=s["batch"], subject_id=s["subject"], teacher_id=s["teacher"], room_id=s["room"])
        for s in latest.sessions
    ])
    return Response({"session_count": len(latest.sessions)})


def published_sessions_for(user):
    """The published classes this user should see (admin: all, teacher: own, student: own batch)."""
    latest = RoutinePublication.objects.first()
    if latest is None:
        return None, []
    sessions = latest.sessions
    if user.role == User.Role.TEACHER:
        sessions = [s for s in sessions if s["teacher"] == user.id]
    elif user.role == User.Role.STUDENT:
        batch_id = user.student_profile.batch_id if hasattr(user, "student_profile") else None
        sessions = [s for s in sessions if s["batch"] == batch_id]
    return latest.published_at, sessions


@api_view(["GET"])
def published_routine(request):
    """GET /api/routine/published/  -> {publishedAt, sessions} filtered for the logged-in user"""
    published_at, sessions = published_sessions_for(request.user)
    return Response({"published_at": published_at, "sessions": sessions})
