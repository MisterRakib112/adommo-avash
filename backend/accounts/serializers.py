import base64
import binascii

from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.db.models import Max
from rest_framework import serializers
from rest_framework.exceptions import Throttled
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from academics.models import Batch, Subject

from .login_limit import is_blocked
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
    """POST {phone, password} -> {access, refresh, user}. Wrong password or inactive user -> 401,
    too many wrong passwords -> 429."""

    default_error_messages = {"no_active_account": "Wrong phone number or password."}

    def validate(self, attrs):
        if is_blocked(self.context["request"], attrs["phone"]):
            raise Throttled(detail="Too many wrong passwords. Wait 15 minutes, then try again.")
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


MAX_PHOTO_BYTES = 300 * 1024


def image_type(data):
    """The real type, read from the file's first bytes. None if it is not a photo we accept."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


class PhotoSerializer(serializers.Serializer):
    """{image: "<base64>"} -> validated_data = {"photo": bytes, "photo_type": "image/webp"}"""

    image = serializers.CharField()

    def validate_image(self, value):
        too_big = serializers.ValidationError("This photo is too large. The limit is 300 KB.")
        if len(value) > MAX_PHOTO_BYTES * 4 / 3 + 4:  # do not even decode it
            raise too_big
        try:
            data = base64.b64decode(value, validate=True)
        except (binascii.Error, ValueError):
            raise serializers.ValidationError("This photo could not be read.")
        if len(data) > MAX_PHOTO_BYTES:
            raise too_big
        if image_type(data) is None:
            raise serializers.ValidationError("Use a JPG, PNG or WebP photo.")
        return data

    def validate(self, attrs):
        return {"photo": attrs["image"], "photo_type": image_type(attrs["image"])}


class ReorderSerializer(serializers.Serializer):
    """{ids: [...]}: teacher ids in the order the website should show them"""

    ids = serializers.ListField(child=serializers.IntegerField(), allow_empty=False)

    def validate_ids(self, ids):
        if len(set(ids)) != len(ids) or User.objects.filter(role=User.Role.TEACHER, id__in=ids).count() != len(ids):
            raise serializers.ValidationError("The teacher list has changed. Reload the page and try again.")
        return ids


class TeacherSerializer(serializers.ModelSerializer):
    """Admin: list, add and edit teachers, with their website profile."""

    subjects = serializers.PrimaryKeyRelatedField(source="teacher_profile.subjects", queryset=Subject.objects.all(), many=True)
    subject_names = serializers.SerializerMethodField()
    password = serializers.CharField(write_only=True, required=False, min_length=6)
    designation = serializers.CharField(source="teacher_profile.designation", required=False, allow_blank=True, max_length=80)
    education = serializers.CharField(source="teacher_profile.education", required=False, allow_blank=True, max_length=120)
    experience_years = serializers.IntegerField(source="teacher_profile.experience_years", required=False, allow_null=True, min_value=1, max_value=60)
    bio = serializers.CharField(source="teacher_profile.bio", required=False, allow_blank=True, max_length=220)
    show_on_website = serializers.BooleanField(source="teacher_profile.show_on_website", required=False)
    display_order = serializers.IntegerField(source="teacher_profile.display_order", required=False, min_value=0, max_value=100_000)
    photo_version = serializers.IntegerField(source="teacher_profile.photo_version", read_only=True)

    class Meta:
        model = User
        fields = ["id", "name", "phone", "subjects", "subject_names", "is_active", "date_joined", "password",
                  "designation", "education", "experience_years", "bio", "show_on_website", "display_order", "photo_version"]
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
        profile = data.pop("teacher_profile", {})
        subjects = profile.pop("subjects", [])
        last = TeacherProfile.objects.aggregate(last=Max("display_order"))["last"] or 0
        profile.setdefault("display_order", last + 1)  # new teachers go to the end of the website list
        password = data.pop("password")
        user = User.objects.create_user(password=password, role=User.Role.TEACHER, **data)
        TeacherProfile.objects.create(user=user, **profile).subjects.set(subjects)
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
        if profile:
            subjects = profile.pop("subjects", None)
            saved, _ = TeacherProfile.objects.update_or_create(user=user, defaults=profile)
            if subjects is not None:
                saved.subjects.set(subjects)
            user.teacher_profile = saved  # so the response shows the new values
        return user
