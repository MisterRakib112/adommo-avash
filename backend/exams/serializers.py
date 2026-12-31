from django.db import transaction
from rest_framework import serializers

from academics.models import Batch, Subject
from questions.models import Question

from .models import LONGEST_EXAM, Exam, ExamQuestion


class ExamSerializer(serializers.ModelSerializer):
    subject = serializers.SlugRelatedField(slug_field="name", queryset=Subject.objects.all())
    batches = serializers.PrimaryKeyRelatedField(queryset=Batch.objects.all(), many=True, allow_empty=False)
    batch_names = serializers.SerializerMethodField()
    # The question ids in order. Written as a list, read back the same way.
    question_ids = serializers.ListField(child=serializers.IntegerField(), write_only=True, required=False)
    questions = serializers.SerializerMethodField()
    total_marks = serializers.SerializerMethodField()
    created_by_name = serializers.CharField(source="created_by.name", read_only=True, default="")

    class Meta:
        model = Exam
        fields = ["id", "title", "kind", "version", "level", "subject", "batches", "batch_names", "start_at",
                  "duration_minutes", "shuffle_questions", "shuffle_options", "status", "question_ids", "questions",
                  "total_marks", "created_by", "created_by_name", "created_at", "published_at"]
        read_only_fields = ["status", "created_by", "created_at", "published_at"]

    def get_batch_names(self, exam):
        return [b.name for b in exam.batches.all()]

    def get_questions(self, exam):
        return [eq.question_id for eq in exam.exam_questions.all()]

    def get_total_marks(self, exam):
        return sum(eq.marks for eq in exam.exam_questions.all())

    def validate_duration_minutes(self, value):
        if not 5 <= value <= LONGEST_EXAM.total_seconds() / 60:
            raise serializers.ValidationError("Duration must be between 5 and 240 minutes.")
        return value

    def validate(self, attrs):
        if self.instance and self.instance.status == Exam.Status.PUBLISHED:
            raise serializers.ValidationError({"detail": "A published exam cannot be changed."})
        get = lambda f: attrs.get(f, getattr(self.instance, f, None))
        version, level, subject = get("version"), get("level"), get("subject")

        # Every batch must match the exam's level and version
        for b in attrs.get("batches", []):
            if b.level != level or b.version != version:
                raise serializers.ValidationError({"batches": f"{b.name} is not a {level.upper()} {dict(Batch._meta.get_field('version').choices)[version]} batch."})

        # Every question must exist and match the exam
        ids = attrs.get("question_ids")
        if ids is not None:
            if len(ids) != len(set(ids)):
                raise serializers.ValidationError({"question_ids": "A question was added twice."})
            found = {q.id: q for q in Question.objects.filter(id__in=ids)}
            for qid in ids:
                q = found.get(qid)
                if q is None:
                    raise serializers.ValidationError({"question_ids": f"Question {qid} does not exist."})
                if q.type != Question.Type.MCQ:
                    raise serializers.ValidationError({"question_ids": f"Question {qid} is a CQ. Exams can only have MCQs."})
                if (q.version, q.level, q.subject_id) != (version, level, subject.id):
                    raise serializers.ValidationError({"question_ids": f"Question {qid} is not a {level.upper()} {subject.name} question in this version."})

        user = self.context["request"].user
        if user.role == "teacher" and subject and not user.teacher_profile.subjects.filter(id=subject.id).exists():
            raise serializers.ValidationError({"subject": f"You do not teach {subject.name}."})
        return attrs

    def _save_questions(self, exam, ids):
        exam.exam_questions.all().delete()
        ExamQuestion.objects.bulk_create([ExamQuestion(exam=exam, question_id=qid, order=i + 1) for i, qid in enumerate(ids)])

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
