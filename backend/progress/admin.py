from django.contrib import admin

from .models import DailyActivity, StudentGoal


@admin.register(DailyActivity)
class DailyActivityAdmin(admin.ModelAdmin):
    list_display = ["student", "date", "questions_answered", "study_minutes", "goal_met"]
    list_filter = ["goal_met"]
    list_select_related = ["student"]
    date_hierarchy = "date"


@admin.register(StudentGoal)
class StudentGoalAdmin(admin.ModelAdmin):
    list_display = ["student", "daily_questions", "daily_study_minutes", "daily_video_minutes"]
    list_select_related = ["student"]
