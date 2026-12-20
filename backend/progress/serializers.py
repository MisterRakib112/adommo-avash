from rest_framework import serializers

from .models import DailyActivity, StudentGoal


class StudentGoalSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentGoal
        fields = ["daily_questions", "daily_study_minutes", "daily_video_minutes"]


class ActivityDaySerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyActivity
        fields = ["date", "questions_answered", "questions_correct", "study_minutes"]
