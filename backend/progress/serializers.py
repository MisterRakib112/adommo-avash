from rest_framework import serializers

from questions.models import Question
from questions.serializers import OptionSerializer, PartSerializer

from . import services
from .models import DailyActivity, FocusTimer, StudentGoal


class StudentGoalSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentGoal
        fields = ["daily_questions", "daily_study_minutes", "daily_video_minutes"]


class ActivityDaySerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyActivity
        fields = ["date", "questions_answered", "questions_correct", "study_minutes", "focus_minutes"]


class HeartbeatSerializer(serializers.Serializer):
    seconds = serializers.IntegerField(min_value=1)  # the server caps it


class FocusTimerSerializer(serializers.ModelSerializer):
    class Meta:
        model = FocusTimer
        fields = ["minutes", "started_at", "ends_at"]
        read_only_fields = ["started_at"]


class PracticeOptionSerializer(OptionSerializer):
    class Meta(OptionSerializer.Meta):
        fields = ["id", "text"]  # never is_correct


class PracticeQuestionSerializer(serializers.ModelSerializer):
    """A question as a student sees it before answering: no correct option, no explanation.
    context["bookmarked"] = ids of the questions this student saved."""

    subject = serializers.CharField(source="subject.name")
    options = PracticeOptionSerializer(many=True)
    bookmarked = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = ["id", "version", "subject", "chapter", "text", "options", "bookmarked"]

    def get_bookmarked(self, question):
        return question.id in self.context["bookmarked"]


class SavedQuestionSerializer(PracticeQuestionSerializer):
    """For the mistake book and bookmarks. `answer` stays null until this student has answered the question.
    context["answered"] = ids of the questions they answered."""

    answer = serializers.SerializerMethodField()

    class Meta(PracticeQuestionSerializer.Meta):
        fields = [*PracticeQuestionSerializer.Meta.fields, "answer"]

    def get_answer(self, question):
        return services.correct_answer(question) if question.id in self.context["answered"] else None


class CqSerializer(serializers.ModelSerializer):
    """A CQ as a student reads it. The model answers are included: the page shows them after a tap."""

    subject = serializers.CharField(source="subject.name")
    parts = PartSerializer(many=True)

    class Meta:
        model = Question
        fields = ["id", "version", "level", "category", "board", "year", "institution", "subject", "chapter", "text", "parts"]


class NewSetSerializer(serializers.Serializer):
    source = serializers.ChoiceField(["chapter", "mistakes", "bookmarks"], default="chapter")
    subject = serializers.IntegerField(required=False)  # subject and chapter only for source "chapter"
    chapter = serializers.CharField(required=False)


class AnswerSerializer(serializers.Serializer):
    question = serializers.IntegerField()
    option = serializers.CharField(max_length=1)
    seconds = serializers.IntegerField(min_value=0, default=0)
