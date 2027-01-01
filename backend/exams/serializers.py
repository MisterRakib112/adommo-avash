from django.db import transaction
from rest_framework import serializers

from academics.models import Batch, Subject
from accounts.serializers import PhotoSerializer
from questions.models import CQ_TOTAL, Question

from .models import LONGEST_EXAM, Exam, ExamQuestion
from .pdf import jpeg_size


class ExamSerializer(serializers.ModelSerializer):
    subject = serializers.SlugRelatedField(slug_field="name", queryset=Subject.objects.all())
    batches = serializers.PrimaryKeyRelatedField(queryset=Batch.objects.all(), many=True, allow_empty=False)
    batch_names = serializers.SerializerMethodField()
    # The question ids in order. Written as a list, read back the same way.
    question_ids = serializers.ListField(child=serializers.IntegerField(), write_only=True, required=False)
    questions = serializers.SerializerMethodField()
    total_marks = serializers.SerializerMethodField()
    created_by_name = serializers.CharField(source="created_by.name", read_only=True, default="")
    taken = serializers.SerializerMethodField()

    class Meta:
        model = Exam
        fields = ["id", "type", "title", "kind", "version", "level", "subject", "batches", "batch_names", "start_at",
                  "duration_minutes", "shuffle_questions", "shuffle_options", "status", "question_ids", "questions",
                  "total_marks", "taken", "created_by", "created_by_name", "created_at", "published_at"]
        read_only_fields = ["status", "created_by", "created_at", "published_at"]

    def get_batch_names(self, exam):
        return [b.name for b in exam.batches.all()]

    def get_questions(self, exam):
        return [eq.question_id for eq in exam.exam_questions.all()]

    def get_total_marks(self, exam):
        return sum(eq.marks for eq in exam.exam_questions.all())

    def get_taken(self, exam):
        """A student has started it. The view adds this; an exam made a moment ago does not have it yet."""
        return getattr(exam, "taken", False)

    def validate_duration_minutes(self, value):
        if not 5 <= value <= LONGEST_EXAM.total_seconds() / 60:
            raise serializers.ValidationError("Duration must be between 5 and 240 minutes.")
        return value

    def validate(self, attrs):
        if self.instance and self.instance.status == Exam.Status.PUBLISHED:
            raise serializers.ValidationError({"detail": "A published exam cannot be changed. Make it a draft first."})
        get = lambda f: attrs.get(f, getattr(self.instance, f, None))
        exam_type, version, level, subject = get("type") or Question.Type.MCQ, get("version"), get("level"), get("subject")

        # Every batch must match the exam's level and version
        for b in attrs.get("batches") or (self.instance.batches.all() if self.instance else []):
            if b.level != level or b.version != version:
                raise serializers.ValidationError({"batches": f"{b.name} is not a {level.upper()} {dict(Batch._meta.get_field('version').choices)[version]} batch."})

        # Every question must exist and match the exam
        ids = attrs.get("question_ids")
        if ids is None and self.instance:
            ids = self.get_questions(self.instance)
        if ids is not None:
            if len(ids) != len(set(ids)):
                raise serializers.ValidationError({"question_ids": "A question was added twice."})
            found = {q.id: q for q in Question.objects.filter(id__in=ids)}
            for qid in ids:
                q = found.get(qid)
                if q is None:
                    raise serializers.ValidationError({"question_ids": f"Question {qid} does not exist."})
                if q.type != exam_type:
                    raise serializers.ValidationError({"question_ids": f"Question {qid} is {'a CQ' if q.type == 'cq' else 'an MCQ'}. This exam takes only {exam_type.upper()}s."})
                if (q.version, q.level, q.subject_id) != (version, level, subject.id):
                    raise serializers.ValidationError({"question_ids": f"Question {qid} is not a {level.upper()} {subject.name} question in this version."})

        user = self.context["request"].user
        if user.role == "teacher" and subject and not subject.teachers.filter(user=user).exists():
            raise serializers.ValidationError({"subject": f"You do not teach {subject.name}."})
        return attrs

    def _save_questions(self, exam, ids):
        exam.exam_questions.all().delete()
        marks = CQ_TOTAL if exam.is_cq else 1
        ExamQuestion.objects.bulk_create([ExamQuestion(exam=exam, question_id=qid, order=i + 1, marks=marks) for i, qid in enumerate(ids)])

    @transaction.atomic
    def create(self, data):
        ids = data.pop("question_ids", [])
        batches = data.pop("batches")
        exam = Exam.objects.create(**data)
        exam.batches.set(batches)
        self._save_questions(exam, ids)
        return exam

    @transaction.atomic
    def update(self, exam, data):
        ids = data.pop("question_ids", None)
        batches = data.pop("batches", None)
        for field, value in data.items():
            setattr(exam, field, value)
        exam.save()
        if batches is not None:
            exam.batches.set(batches)
        if ids is not None:
            self._save_questions(exam, ids)
        return exam


class PickSerializer(serializers.Serializer):
    question = serializers.IntegerField()
    option = serializers.CharField(max_length=1)


class SaveAnswersSerializer(serializers.Serializer):
    answers = PickSerializer(many=True, allow_empty=False)


class PageSerializer(PhotoSerializer):
    """{image: "<base64>"} -> validated_data["photo"], a JPEG that fits in the PDF"""

    def validate_image(self, value):
        data = super().validate_image(value)
        if jpeg_size(data) is None:
            raise serializers.ValidationError("Use a JPG photo.")
        return data


class PartMarksSerializer(serializers.Serializer):
    question = serializers.IntegerField()
    part = serializers.CharField(max_length=1)
    marks = serializers.IntegerField(min_value=0)


class GiveMarksSerializer(serializers.Serializer):
    marks = PartMarksSerializer(many=True, allow_empty=False)
