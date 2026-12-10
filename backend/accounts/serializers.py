from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from academics.models import Batch, Subject

from .models import StudentProfile, TeacherProfile, User


def user_payload(user):
    """The user data the frontend needs after login and on page load (GET /api/auth/me/)."""
    data = {"id": user.id, "name": user.name, "phone": user.phone, "role": user.role}
    if user.role == User.Role.STUDENT and hasattr(user, "student_profile"):
        batch = user.student_profile.batch
        data.update(batch=batch.id, batch_name=batch.name, level=batch.level, version=batch.version)
    if user.role == User.Role.TEACHER and hasattr(user, "teacher_profile"):
        data["subjects"] = [s.name for s in user.teacher_profile.subjects.all()]
    return data


def tokens_for(user):
    refresh = RefreshToken.for_user(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


class LoginSerializer(TokenObtainPairSerializer):
    """POST {phone, password} -> {access, refresh, user}. Wrong password or inactive user -> 401."""

    default_error_messages = {"no_active_account": "Wrong phone number or password."}

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = user_payload(self.user)
        return data


class RegisterSerializer(serializers.Serializer):
    """Public sign-up. Always creates a STUDENT; teachers and admins are added by the admin."""

    name = serializers.CharField(max_length=100)
    phone = serializers.RegexField(r"^01[3-9]\d{8}$", error_messages={"invalid": "Enter a valid 11-digit Bangladeshi mobile number."})
    password = serializers.CharField(write_only=True, min_length=6)
    batch = serializers.PrimaryKeyRelatedField(queryset=Batch.objects.filter(is_active=True))

    def validate_phone(self, value):
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError("This phone number is already registered.")
        return value

    @transaction.atomic
    def create(self, data):
        user = User.objects.create_user(phone=data["phone"], password=data["password"], name=data["name"].strip(), role=User.Role.STUDENT)
        StudentProfile.objects.create(user=user, batch=data["batch"])
        return user


class StudentSerializer(serializers.ModelSerializer):
    """Admin: list, add and edit students."""

    batch = serializers.PrimaryKeyRelatedField(source="student_profile.batch", queryset=Batch.objects.all())
    batch_name = serializers.CharField(source="student_profile.batch.name", read_only=True)
    guardian_phone = serializers.CharField(source="student_profile.guardian_phone", required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, required=False, min_length=6)

    class Meta:
        model = User
        fields = ["id", "name", "phone", "batch", "batch_name", "guardian_phone", "is_active", "date_joined", "password"]
        read_only_fields = ["date_joined"]

    def validate(self, attrs):
        if self.instance is None and not attrs.get("password"):
            raise serializers.ValidationError({"password": "Set a password for the new student."})
        if attrs.get("password"):
            validate_password(attrs["password"])
        return attrs

    @transaction.atomic
    def create(self, data):
        profile = data.pop("student_profile")
        password = data.pop("password")
        user = User.objects.create_user(password=password, role=User.Role.STUDENT, **data)
        StudentProfile.objects.create(user=user, **profile)
        return user

    @transaction.atomic
    def update(self, user, data):
        profile = data.pop("student_profile", {})
        password = data.pop("password", None)
        for field, value in data.items():
            setattr(user, field, value)
        if password:
            user.set_password(password)
        user.save()
        for field, value in profile.items():
            setattr(user.student_profile, field, value)
        user.student_profile.save()
        return user


class TeacherSerializer(serializers.ModelSerializer):
    """Admin: list, add and edit teachers."""

    subjects = serializers.PrimaryKeyRelatedField(source="teacher_profile.subjects", queryset=Subject.objects.all(), many=True)
    subject_names = serializers.SerializerMethodField()
    password = serializers.CharField(write_only=True, required=False, min_length=6)

    class Meta:
        model = User
        fields = ["id", "name", "phone", "subjects", "subject_names", "is_active", "date_joined", "password"]
        read_only_fields = ["date_joined"]

    def get_subject_names(self, user):
        return [s.name for s in user.teacher_profile.subjects.all()] if hasattr(user, "teacher_profile") else []

    def validate(self, attrs):
        if self.instance is None and not attrs.get("password"):
            raise serializers.ValidationError({"password": "Set a password for the new teacher."})
        if attrs.get("password"):
            validate_password(attrs["password"])
        return attrs

    @transaction.atomic
    def create(self, data):
        subjects = data.pop("teacher_profile", {}).get("subjects", [])
        password = data.pop("password")
        user = User.objects.create_user(password=password, role=User.Role.TEACHER, **data)
        TeacherProfile.objects.create(user=user).subjects.set(subjects)
        return user

    @transaction.atomic
    def update(self, user, data):
        profile = data.pop("teacher_profile", None)
        password = data.pop("password", None)
        for field, value in data.items():
            setattr(user, field, value)
        if password:
            user.set_password(password)
        user.save()
        if profile is not None and "subjects" in profile:
            TeacherProfile.objects.get_or_create(user=user)[0].subjects.set(profile["subjects"])
        return user
