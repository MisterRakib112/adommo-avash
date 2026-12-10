from rest_framework import serializers

from accounts.models import User

from .clash import find_clashes
from .models import ClassSession


class ClassSessionSerializer(serializers.ModelSerializer):
    # Names are sent along with the ids so the frontend does not need extra lookups
    batch_name = serializers.CharField(source="batch.name", read_only=True)
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    teacher_name = serializers.CharField(source="teacher.name", read_only=True)
    room_name = serializers.CharField(source="room.name", read_only=True)
    teacher = serializers.PrimaryKeyRelatedField(queryset=User.objects.filter(role=User.Role.TEACHER, is_active=True))

    class Meta:
        model = ClassSession
        fields = ["id", "day", "start_time", "end_time", "batch", "batch_name", "subject", "subject_name",
                  "teacher", "teacher_name", "room", "room_name"]

    def validate(self, attrs):
        # On PATCH some fields are missing, so fall back to the saved values
        get = lambda f: attrs.get(f, getattr(self.instance, f, None))
        start, end = get("start_time"), get("end_time")
        if start and end and end <= start:
            raise serializers.ValidationError({"end_time": "End time must be after start time."})

        teacher, subject = get("teacher"), get("subject")
        profile = getattr(teacher, "teacher_profile", None)
        if profile and not profile.subjects.filter(id=subject.id).exists():
            raise serializers.ValidationError({"teacher": f"{teacher.name} does not teach {subject.name}."})

        clashes = find_clashes(get("day"), start, end, teacher, get("room"), get("batch"),
                               exclude_id=self.instance.id if self.instance else None)
        if clashes:
            raise serializers.ValidationError({"clashes": clashes})
        return attrs
