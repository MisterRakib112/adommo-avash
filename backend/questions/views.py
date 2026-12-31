from django.db.models import F, ProtectedError, Q
from rest_framework import status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from accounts.permissions import IsAdminOrTeacher

from .models import MIN_ATTEMPTS, Question
from .serializers import QuestionSerializer


class QuestionViewSet(viewsets.ModelViewSet):
    """/api/questions/   admin + teachers
    Filters: ?version=bn ?level=ssc ?type=mcq ?category=board ?subject=Physics ?chapter=.. ?board=.. ?year=..
             ?difficulty=easy|medium|hard|unmeasured ?mine=true ?search=text
    Teachers can edit and delete only their own questions; the admin can edit all.
    """

    serializer_class = QuestionSerializer
    permission_classes = [IsAdminOrTeacher]

    def get_queryset(self):
        qs = Question.objects.select_related("subject", "created_by").prefetch_related("options", "parts")
        p = self.request.query_params
        for field in ("version", "level", "type", "category", "chapter", "board", "year"):
            if p.get(field):
                qs = qs.filter(**{field: p[field]})
        if p.get("subject"):
            qs = qs.filter(subject__name=p["subject"])
        if p.get("mine") == "true":
            qs = qs.filter(created_by=self.request.user)
        if p.get("search"):
            s = p["search"]
            qs = qs.filter(Q(text__icontains=s) | Q(chapter__icontains=s) | Q(institution__icontains=s))
        d = p.get("difficulty")
        if d == "unmeasured":
            qs = qs.filter(attempts__lt=MIN_ATTEMPTS)
        elif d in ("easy", "medium", "hard"):
            # "correct / attempts >= 0.7" is written as "correct >= attempts * 0.7" so the database can check it
            qs = qs.filter(attempts__gte=MIN_ATTEMPTS)
            if d == "easy":
                qs = qs.filter(correct__gte=F("attempts") * 7 / 10.0)
            elif d == "medium":
                qs = qs.filter(correct__gte=F("attempts") * 4 / 10.0, correct__lt=F("attempts") * 7 / 10.0)
            else:
                qs = qs.filter(correct__lt=F("attempts") * 4 / 10.0)
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def check_owner(self, question):
        user = self.request.user
        if user.role != "admin" and question.created_by_id != user.id:
            raise PermissionDenied("Only the author or the admin can change this question.")

    def update(self, request, *args, **kwargs):
        # Check ownership BEFORE validating, so a teacher gets "not your question" first
        self.check_owner(self.get_object())
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        question = self.get_object()
        self.check_owner(question)
        try:
            question.delete()
        except ProtectedError:
            return Response({"detail": "This question is used in an exam, so it cannot be deleted."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_204_NO_CONTENT)
