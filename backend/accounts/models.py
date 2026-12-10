from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.validators import RegexValidator
from django.db import models
from django.utils import timezone

# Bangladeshi mobile number: 01 + operator digit 3-9 + 8 digits, e.g. 01712345678
phone_validator = RegexValidator(r"^01[3-9]\d{8}$", "Enter a valid 11-digit Bangladeshi mobile number.")


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, phone, password=None, **extra):
        if not phone:
            raise ValueError("A phone number is required")
        user = self.model(phone=phone, **extra)
        user.set_password(password)  # stores a salted hash, never the plain password
        user.save(using=self._db)
        return user

    def create_superuser(self, phone, password=None, **extra):
        extra.setdefault("role", User.Role.ADMIN)
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        return self.create_user(phone, password, **extra)


class User(AbstractBaseUser, PermissionsMixin):
    """One table for everyone. `role` decides what a person can do."""

    class Role(models.TextChoices):
        ADMIN = "admin", "Admin"
        TEACHER = "teacher", "Teacher"
        STUDENT = "student", "Student"

    phone = models.CharField(max_length=11, unique=True, validators=[phone_validator],
                             error_messages={"unique": "This phone number is already registered."})
    name = models.CharField(max_length=100)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.STUDENT)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)  # may open the Django admin site
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "phone"
    REQUIRED_FIELDS = ["name"]

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.phone})"


class TeacherProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="teacher_profile")
    subjects = models.ManyToManyField("academics.Subject", blank=True, related_name="teachers")

    def __str__(self):
        return f"Teacher: {self.user.name}"


class StudentProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="student_profile")
    batch = models.ForeignKey("academics.Batch", on_delete=models.PROTECT, related_name="students")
    guardian_phone = models.CharField(max_length=11, blank=True, validators=[phone_validator])

    def __str__(self):
        return f"Student: {self.user.name}"
