import base64

from django.http import Http404
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import User
from accounts.permissions import IsAdminOrTeacher, IsStudent
from notifications.models import notify
from progress.views import batch_of

from .models import Doubt
from .serializers import AnswerSerializer, AskSerializer, DoubtSerializer

MAX_PER_DAY = 10  # each may hold a 300 KB photo
LIST_SIZE = 100


class DoubtViewSet(mixins.DestroyModelMixin, viewsets.GenericViewSet):
    """/api/doubts/  Students: their own. Teachers: the subjects they teach. Admin: all."""

    serializer_class = DoubtSerializer

    def get_permissions(self):
        return [{"create": IsStudent, "answer": IsAdminOrTeacher}.get(self.action, IsAuthenticated)()]

    def get_queryset(self):
        user = self.request.user
        qs = Doubt.objects.defer("photo").select_related("student__student_profile__batch", "subject", "answered_by")
        if user.role == User.Role.ADMIN:
            return qs
        if user.role == User.Role.TEACHER:
            return qs.filter(subject__teachers__user=user)
        return qs.filter(student=user)

    def list(self, request):
        """GET ?status=waiting (longest waiting first) or ?status=answered (newest answer first), else all, newest first"""
        qs = self.get_queryset()
        if request.query_params.get("status") == "waiting":
            qs = qs.filter(answered_at=None).order_by("id")
        elif request.query_params.get("status") == "answered":
            qs = qs.exclude(answered_at=None).order_by("-answered_at")
        # shortcut: only the first 100, add pages when someone needs older ones
        return Response(self.get_serializer(qs[:LIST_SIZE], many=True).data)

    def create(self, request):
        """POST {subject, text, image?: "<base64>"}  -> tells the teachers of the subject, or the admin if there are none"""
        batch = batch_of(request.user)
        if not batch:
            raise ValidationError({"detail": "You are not in a batch yet. Please ask the office to add you."})
        serializer = AskSerializer(data=request.data, context={"batch": batch})
        serializer.is_valid(raise_exception=True)
        if Doubt.objects.filter(student=request.user, created_at__date=timezone.localdate()).count() >= MAX_PER_DAY:
            raise ValidationError({"detail": f"You asked {MAX_PER_DAY} questions today, great work! You can ask more tomorrow."})
        doubt = Doubt.objects.create(student=request.user, **serializer.validated_data)

        active = User.objects.filter(is_active=True)
        teachers = active.filter(role=User.Role.TEACHER, teacher_profile__subjects=doubt.subject)
        text = (f"New {doubt.subject.name} question", f"{request.user.name}: {doubt.text[:100] or 'sent a photo'}")
        if teachers:
            notify(teachers, *text, "/teacher/doubts")
        else:
            notify(active.filter(role=User.Role.ADMIN), *text, "/admin/doubts")
        return Response(self.get_serializer(doubt).data, status=status.HTTP_201_CREATED)

    def perform_destroy(self, doubt):
        user = self.request.user
        if user.role == User.Role.TEACHER:
            raise PermissionDenied("Only the student or the admin can delete a question.")
        if user.role == User.Role.STUDENT and not Doubt.objects.filter(pk=doubt.pk, answered_at=None).delete()[0]:
            raise ValidationError({"detail": "This question has an answer already, so it stays in your list."})
        if user.role == User.Role.ADMIN:
            doubt.delete()

    @action(detail=True)
    def photo(self, request, pk=None):
        """GET -> {image: data URL}. Apart from the list, because it is big and private."""
        doubt = self.get_object()
        if not doubt.photo_type:
            raise Http404
        return Response({"image": f"data:{doubt.photo_type};base64,{base64.b64encode(doubt.photo).decode()}"})

    @action(detail=True, methods=["put"])
    def answer(self, request, pk=None):
        """PUT {answer}  The first answer tells the student. Later only its writer or the admin can change it."""
        doubt = self.get_object()
        serializer = AnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        changes = {**serializer.validated_data, "answered_by": request.user}
        row = Doubt.objects.filter(pk=doubt.pk)
        # One statement, so of two teachers who answer at the same moment only the first one counts
        if row.filter(answered_at=None).update(**changes, answered_at=timezone.now()):
            notify([doubt.student], "Your question has an answer",
                   f"{request.user.name} answered your {doubt.subject.name} question.", "/student/ask")
        elif request.user.role == User.Role.ADMIN or doubt.answered_by_id == request.user.id:
            row.update(**changes)
        else:
            raise ValidationError({"detail": "Another teacher has just answered this question."})
        return Response(self.get_serializer(self.get_object()).data)
