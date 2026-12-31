from django.db import transaction
from rest_framework import serializers

from academics.models import Subject
from exams.services import regrading

from .models import CATEGORIES, CQ_TOTAL, ENABLED_LEVELS, ENABLED_TYPES, CqPart, McqOption, Question


class OptionSerializer(serializers.ModelSerializer):
    # The frontend calls the label "id" (a, b, c, d)
    id = serializers.CharField(source="label")

    class Meta:
        model = McqOption
        fields = ["id", "text", "is_correct"]


class CqPartSerializer(serializers.ModelSerializer):
    marks = serializers.IntegerField(min_value=1, max_value=CQ_TOTAL)

    class Meta:
        model = CqPart
        fields = ["label", "text", "marks", "model_answer"]


class QuestionSerializer(serializers.ModelSerializer):
    # Subject is sent and received by name ("Physics"), which keeps the frontend simple
    subject = serializers.SlugRelatedField(slug_field="name", queryset=Subject.objects.all())
    options = OptionSerializer(many=True, required=False)  # MCQ
    parts = CqPartSerializer(many=True, required=False)  # CQ
    difficulty = serializers.CharField(read_only=True)
    created_by_name = serializers.CharField(source="created_by.name", read_only=True, default="")

    class Meta:
        model = Question
        fields = ["id", "version", "level", "type", "category", "board", "year", "institution", "subject", "chapter",
                  "text", "explanation", "options", "parts", "attempts", "correct", "difficulty", "created_by", "created_by_name",
                  "created_at", "updated_at"]
        read_only_fields = ["attempts", "correct", "created_by", "created_at", "updated_at"]

    def validate(self, attrs):
        get = lambda f: attrs.get(f, getattr(self.instance, f, None))
        level, qtype, category = get("level"), get("type") or "mcq", get("category")

        if level not in ENABLED_LEVELS:
            raise serializers.ValidationError({"level": f"{level.upper()} questions are coming soon."})
        if qtype not in ENABLED_TYPES:
            raise serializers.ValidationError({"type": f"{qtype.upper()} questions are coming soon."})
        if self.instance and qtype != self.instance.type:  # exams and practice may already use it
            raise serializers.ValidationError({"type": "An MCQ cannot become a CQ, or the other way round. Make a new question."})
        if category not in CATEGORIES[level]:
            raise serializers.ValidationError({"category": f"{level.upper()} has no '{category}' section."})

        if category == "board" and not (get("board") and get("year")):
            raise serializers.ValidationError({"board": "Board questions need the board and the year."})
        if category in ("school", "college", "varsity") and not (get("institution") or "").strip():
            raise serializers.ValidationError({"institution": "Write the institution name."})

        subject = get("subject")
        if subject and not (subject.for_ssc if level == "ssc" else subject.for_hsc):
            raise serializers.ValidationError({"subject": f"{subject.name} is not taught at {level.upper()}."})

        # A teacher may only write questions for subjects they teach
        user = self.context["request"].user
        if user.role == "teacher" and subject and not user.teacher_profile.subjects.filter(id=subject.id).exists():
            raise serializers.ValidationError({"subject": f"You do not teach {subject.name}."})

        if qtype == "cq":
            attrs.pop("options", None)
            self.check_parts(attrs.get("parts"))
        else:
            attrs.pop("parts", None)
            self.check_options(attrs.get("options"))

        # Keep only the source fields that belong to the category
        if category == "board":
            attrs["institution"] = ""
        elif category in ("school", "college", "varsity"):
            attrs["board"] = ""
        else:
            attrs["board"] = attrs["year"] = attrs["institution"] = ""
        return attrs

    def check_options(self, options):
        if options is not None:
            texts = [o["text"].strip() for o in options]
            if len(options) != 4 or sorted(o["label"] for o in options) != ["a", "b", "c", "d"]:
                raise serializers.ValidationError({"options": "An MCQ needs exactly four options, a to d."})
            if any(not t for t in texts):
                raise serializers.ValidationError({"options": "Fill in all four options."})
            if len(set(texts)) < 4:
                raise serializers.ValidationError({"options": "Two options are the same."})
            if sum(1 for o in options if o.get("is_correct")) != 1:
                raise serializers.ValidationError({"options": "Mark exactly one option as correct."})
        elif self.instance is None:
            raise serializers.ValidationError({"options": "Options are required."})

    def check_parts(self, parts):
        if parts is not None:
            if [p["label"] for p in parts] not in (["a", "b", "c"], ["a", "b", "c", "d"]):
                raise serializers.ValidationError({"parts": "A CQ needs 3 parts (a to c) or 4 parts (a to d)."})
            total = sum(p["marks"] for p in parts)
            if total != CQ_TOTAL:
                raise serializers.ValidationError({"parts": f"The marks must add up to {CQ_TOTAL}, not {total}."})
            if self.instance and self.instance.exam_uses.filter(exam__status="published").exists() and (
                    [(p["label"], p["marks"]) for p in parts] != list(self.instance.parts.values_list("label", "marks"))):
                raise serializers.ValidationError({"parts": "This CQ is in a published exam, so its parts and their marks must stay the same. You can change the texts."})
        elif self.instance is None:
            raise serializers.ValidationError({"parts": "Parts are required."})

    def save_choices(self, question, options, parts):
        """None = not sent, so keep what is there"""
        if options is not None:
            question.options.all().delete()
            McqOption.objects.bulk_create([McqOption(question=question, **o) for o in options])
        if parts is not None:
            question.parts.all().delete()
            CqPart.objects.bulk_create([CqPart(question=question, **p) for p in parts])

    @transaction.atomic
    def create(self, data):
        options, parts = data.pop("options", None), data.pop("parts", None)
        question = Question.objects.create(**data)
        self.save_choices(question, options, parts)
        return question

    def update(self, question, data):
        options, parts = data.pop("options", None), data.pop("parts", None)
        with regrading(question):
            for field, value in data.items():
                setattr(question, field, value)
            question.save()
            self.save_choices(question, options, parts)
        return question
