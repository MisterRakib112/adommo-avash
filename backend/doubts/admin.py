from django.contrib import admin

from .models import Doubt


@admin.register(Doubt)
class DoubtAdmin(admin.ModelAdmin):
    list_display = ["student", "subject", "created_at", "answered_by", "answered_at"]
    list_filter = ["subject"]
    list_select_related = ["student", "subject", "answered_by"]
    raw_id_fields = ["student", "answered_by"]

    def get_queryset(self, request):
        return super().get_queryset(request).defer("photo")
