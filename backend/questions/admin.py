from django.contrib import admin

from .models import McqOption, Question


class OptionInline(admin.TabularInline):
    model = McqOption
    extra = 0


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ["__str__", "version", "level", "category", "subject", "chapter"]
    list_filter = ["version", "level", "category", "subject"]
    inlines = [OptionInline]
