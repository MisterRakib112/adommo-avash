from django.db.models import Count, ProtectedError, Q
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response

from accounts.permissions import IsAdminOrReadOnly

from .models import Batch, Room, Subject
from .serializers import BatchSerializer, RoomSerializer, SubjectSerializer


class ProtectedDeleteMixin:
    """If other data still uses this row (e.g. a batch with students), say so instead of crashing."""

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "This is still used by other records (students, classes, questions or exams). Remove those first."},
                status=status.HTTP_400_BAD_REQUEST,
            )


class BatchViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):
    """/api/batches/  Anyone may list active batches (the register page needs them). Admin may change."""

    serializer_class = BatchSerializer

    def get_permissions(self):
        if self.action == "list" and not self.request.user.is_authenticated:
            return [permissions.AllowAny()]
        return [IsAdminOrReadOnly()]

    def get_queryset(self):
        qs = Batch.objects.annotate(student_count=Count("students", filter=Q(students__user__is_active=True)))
        if not (self.request.user.is_authenticated and self.request.user.role == "admin"):
            qs = qs.filter(is_active=True)
        return qs


class SubjectViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):
    """/api/subjects/"""

    serializer_class = SubjectSerializer
    permission_classes = [IsAdminOrReadOnly]
    queryset = Subject.objects.all()


class RoomViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):
    """/api/rooms/"""

    serializer_class = RoomSerializer
    permission_classes = [IsAdminOrReadOnly]
    queryset = Room.objects.all()
