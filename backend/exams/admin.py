from django.contrib import admin

from .models import Exam, ExamQuestion


class ExamQuestionInline(admin.TabularInline):
    model = ExamQuestion
    extra = 0


@admin.register(Exam)
class ExamAdmin(admin.ModelAdmin):
    list_display = ["title", "kind", "subject", "start_at", "status"]
    list_filter = ["kind", "status"]
    inlines = [ExamQuestionInline]
