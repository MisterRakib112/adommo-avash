from rest_framework import serializers

from academics.models import Subject
from accounts.serializers import PhotoSerializer

from .models import Doubt


class DoubtSerializer(serializers.ModelSerializer):
    """What everyone who may see the question gets. Never the phone number."""

    student_name = serializers.CharField(source="student.name")
    batch_name = serializers.CharField(source="student.student_profile.batch.name", default="")
    subject_name = serializers.CharField(source="subject.name")
    has_photo = serializers.BooleanField(source="photo_type")
    answered_by_name = serializers.CharField(source="answered_by.name", default="")

    class Meta:
        model = Doubt
        fields = ["id", "student_name", "batch_name", "subject_name", "text", "has_photo", "created_at",
                  "answer", "answered_by", "answered_by_name", "answered_at"]


class AskSerializer(PhotoSerializer):
    """{subject, text, image?: "<base64>"} -> the fields of a new Doubt. Pass the student's batch in the context."""

    subject = serializers.PrimaryKeyRelatedField(queryset=Subject.objects.all(), error_messages={"null": "Pick a subject."})
    text = serializers.CharField(max_length=2000, allow_blank=True, default="")
    image = serializers.CharField(required=False)

    def validate_subject(self, subject):
        level = self.context["batch"].level
        if not (subject.for_ssc if level == "ssc" else subject.for_hsc):
            raise serializers.ValidationError("Pick a subject of your class.")
        return subject

    def validate(self, attrs):
        photo = super().validate(attrs) if "image" in attrs else {}
        if not attrs["text"] and not photo:
            raise serializers.ValidationError({"text": "Write your question or add a photo of it."})
        return {"subject": attrs["subject"], "text": attrs["text"], **photo}


class AnswerSerializer(serializers.Serializer):
    answer = serializers.CharField(max_length=4000, error_messages={"blank": "Write an answer first."})
