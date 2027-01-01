from django.db.models import Exists, OuterRef
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from accounts.models import User
from accounts.permissions import IsAdminOrTeacher
from notifications.models import notify

from . import services
from .models import MAX_PHOTO_MB, Exam, ExamAttempt
from .serializers import ExamSerializer


def students_of(exam):
    return User.objects.filter(role=User.Role.STUDENT, is_active=True, student_profile__batch__in=exam.batches.all())


class ExamViewSet(viewsets.ModelViewSet):
    """/api/exams/   admin + teachers (a teacher sees and edits only exams they created)
    POST {id}/publish/    lock the exam and notify the students of its batches
    POST {id}/unpublish/  make it a draft again, only while no student has started it
    Filters: ?status=draft|published  ?kind=daily|weekly|monthly
    """

    serializer_class = ExamSerializer
    permission_classes = [IsAdminOrTeacher]

    def get_queryset(self):
        qs = (Exam.objects.select_related("subject", "created_by").prefetch_related("batches", "exam_questions")
              .annotate(taken=Exists(ExamAttempt.objects.filter(exam=OuterRef("pk")))))
        user = self.request.user
        if user.role == "teacher":
            qs = qs.filter(created_by=user)
        for field in ("status", "kind"):
            if self.request.query_params.get(field):
                qs = qs.filter(**{field: self.request.query_params[field]})
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def destroy(self, request, *args, **kwargs):
        exam = self.get_object()
        if exam.status == Exam.Status.PUBLISHED:
            raise PermissionDenied("A published exam cannot be deleted. Make it a draft first.")
        exam.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):
        exam = self.get_object()
        if exam.status == Exam.Status.PUBLISHED:
            return Response({"detail": "This exam is already published."}, status=status.HTTP_400_BAD_REQUEST)
        if not exam.exam_questions.exists():
            return Response({"detail": "Add at least one question before publishing."}, status=status.HTTP_400_BAD_REQUEST)
        if exam.start_at <= timezone.now():
            return Response({"detail": "The start time has already passed. Change it first."}, status=status.HTTP_400_BAD_REQUEST)
        if exam.is_cq and (used := services.photo_mb()) > MAX_PHOTO_MB:
            return Response({"detail": f"Old photos fill {used:.0f} MB of the database, so there is no safe room for a new CQ exam. "
                                       "The admin can delete the photos of marked exams in CQ review."}, status=status.HTTP_400_BAD_REQUEST)
        exam.status = Exam.Status.PUBLISHED
        exam.published_at = timezone.now()
        exam.save(update_fields=["status", "published_at"])
        students = students_of(exam)
        local_start = timezone.localtime(exam.start_at)
        notify(students, f"New exam: {exam.title}", f"Starts {local_start:%d %b, %I:%M %p}, {exam.duration_minutes} minutes."
               + (" CQ: write on paper, then send photos." if exam.is_cq else ""), "/student/exams")
        return Response({**self.get_serializer(exam).data, "notified": students.count()})

    @action(detail=True, methods=["post"])
    def unpublish(self, request, pk=None):
        exam = self.get_object()
        if exam.status != Exam.Status.PUBLISHED:
            return Response({"detail": "This exam is already a draft."}, status=status.HTTP_400_BAD_REQUEST)
        if exam.taken:
            return Response({"detail": "A student has already started this exam, so it cannot be changed."}, status=status.HTTP_400_BAD_REQUEST)
        exam.status, exam.published_at = Exam.Status.DRAFT, None
        exam.save(update_fields=["status", "published_at"])
        if exam.end_at > timezone.now():  # nobody waits for an exam that is over
            notify(students_of(exam), f"Exam on hold: {exam.title}", "Your teacher is changing it. You get a new message when it is ready.", "/student/exams")
        return Response(self.get_serializer(exam).data)
