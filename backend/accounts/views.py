import base64

from django.db import transaction
from django.db.models import Q
from django.http import Http404
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import Throttled
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .login_limit import RegisterThrottle
from .models import TeacherProfile, User
from .permissions import IsAdmin
from .serializers import (LoginSerializer, PhotoSerializer, RegisterSerializer, ReorderSerializer, StudentSerializer,
                          TeacherSerializer, tokens_for, user_payload)


class LoginView(TokenObtainPairView):
    """POST /api/auth/login/  {phone, password}"""

    serializer_class = LoginSerializer
    permission_classes = [permissions.AllowAny]


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/  {name, phone, password, batch} -> logged in as the new student"""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [RegisterThrottle]

    def throttled(self, request, wait):
        raise Throttled(detail="Too many sign-ups from this network. Please try again in an hour.")

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({**tokens_for(user), "user": user_payload(user)}, status=status.HTTP_201_CREATED)


class MeView(generics.GenericAPIView):
    """GET /api/auth/me/  -> the logged-in user"""

    def get(self, request):
        return Response(user_payload(request.user))


class SoftDeleteMixin:
    """DELETE does not remove the person (their exam results must stay). It deactivates the account."""

    def perform_destroy(self, user):
        user.is_active = False
        user.save(update_fields=["is_active"])


class StudentViewSet(SoftDeleteMixin, viewsets.ModelViewSet):
    """/api/students/  (admin only)   filters: ?batch=ID  ?search=text  ?active=true|false"""

    serializer_class = StudentSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        qs = User.objects.filter(role=User.Role.STUDENT).select_related("student_profile__batch")
        params = self.request.query_params
        if params.get("batch", "").isdecimal():
            qs = qs.filter(student_profile__batch_id=params["batch"])
        if params.get("active") in ("true", "false"):
            qs = qs.filter(is_active=params["active"] == "true")
        if params.get("search"):
            qs = qs.filter(Q(name__icontains=params["search"]) | Q(phone__icontains=params["search"]))
        return qs


class TeacherViewSet(SoftDeleteMixin, viewsets.ModelViewSet):
    """/api/teachers/  (admin only)   filters: ?search=text  ?active=true|false"""

    serializer_class = TeacherSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        qs = User.objects.filter(role=User.Role.TEACHER).prefetch_related("teacher_profile__subjects")
        params = self.request.query_params
        if params.get("active") in ("true", "false"):
            qs = qs.filter(is_active=params["active"] == "true")
        if params.get("search"):
            qs = qs.filter(Q(name__icontains=params["search"]) | Q(phone__icontains=params["search"]))
        return qs

    @action(detail=True, methods=["get", "put", "delete"])
    def photo(self, request, pk=None):
        """GET -> {image: data URL} (works for hidden teachers too)   PUT {image: "<base64>"}   DELETE"""
        teacher = self.get_object()
        if request.method == "GET":
            profile = TeacherProfile.objects.filter(user=teacher, photo__isnull=False).first()
            if not profile:
                raise Http404
            return Response({"image": f"data:{profile.photo_type};base64,{base64.b64encode(profile.photo).decode()}"})

        changes = {"photo": None, "photo_type": "", "photo_updated_at": None}
        if request.method == "PUT":
            serializer = PhotoSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            changes = {**serializer.validated_data, "photo_updated_at": timezone.now()}
        TeacherProfile.objects.update_or_create(user=teacher, defaults=changes)
        return Response(self.get_serializer(self.get_object()).data)

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        """POST /api/teachers/reorder/ {ids: [...]}  -> the website shows teachers in this order"""
        serializer = ReorderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ids = serializer.validated_data["ids"]
        with transaction.atomic():
            for order, pk in enumerate(ids, start=1):
                TeacherProfile.objects.update_or_create(user_id=pk, defaults={"display_order": order})
        return Response({"ids": ids})
