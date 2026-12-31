from django.contrib import admin

from exams.services import regrading

from .models import McqOption, Question


class OptionInline(admin.TabularInline):
    model = McqOption
    extra = 0


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ["__str__", "version", "level", "category", "subject", "chapter"]
    list_filter = ["version", "level", "category", "subject"]
    inlines = [OptionInline]

    def save_related(self, request, form, formsets, change):
        with regrading(form.instance):
            super().save_related(request, form, formsets, change)
