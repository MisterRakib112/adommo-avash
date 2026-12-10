from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.models import User
from accounts.permissions import IsAdmin, IsAdminOrTeacher, IsTeacher
from notifications.models import notify

from .models import AvailabilityRequest
from .serializers import RequestSerializer, ResponseSerializer


class AvailabilityRequestViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    """/api/availability/requests/
    GET   admin + teachers (teachers only see their own reply)
    POST  admin: send a new request to every teacher
    POST  {id}/close/    admin
    PUT   {id}/respond/  teacher: create or change their reply
    """

    serializer_class = RequestSerializer
    queryset = AvailabilityRequest.objects.select_related("subject")

    def get_permissions(self):
        if self.action in ("create", "close"):
            return [IsAdmin()]
        if self.action == "respond":
            return [IsTeacher()]
        return [IsAdminOrTeacher()]

    def perform_create(self, serializer):
        req = serializer.save(created_by=self.request.user)
        teachers = User.objects.filter(role=User.Role.TEACHER, is_active=True)
        notify(teachers, "Availability request", f"Avash is asking: {req.title}", "/teacher/availability")

    @action(detail=True, methods=["post"])
    def close(self, request, pk=None):
        req = self.get_object()
        req.status = AvailabilityRequest.Status.CLOSED
        req.save(update_fields=["status"])
        return Response(self.get_serializer(req).data)

    @action(detail=True, methods=["put"])
    def respond(self, request, pk=None):
        req = self.get_object()
        if req.status == AvailabilityRequest.Status.CLOSED:
            return Response({"detail": "This request is closed."}, status=status.HTTP_400_BAD_REQUEST)
        serializer = ResponseSerializer(data=request.data, context={"availability_request": req})
        serializer.is_valid(raise_exception=True)
        serializer.save_for(request.user)
        return Response(self.get_serializer(req).data)
