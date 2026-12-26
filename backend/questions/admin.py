from django.contrib import admin

from .models import CqPart, McqOption, Question


class OptionInline(admin.TabularInline):
    model = McqOption
    extra = 0


class PartInline(admin.TabularInline):
    model = CqPart
    extra = 0


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ["__str__", "version", "level", "type", "category", "subject", "chapter"]
    list_filter = ["version", "level", "type", "category", "subject"]
    inlines = [OptionInline, PartInline]
