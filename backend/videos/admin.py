from django.contrib import admin

from .models import Video


@admin.register(Video)
class VideoAdmin(admin.ModelAdmin):
    list_display = ["name", "subject", "chapter", "level", "version", "is_visible"]
    list_filter = ["level", "subject", "is_visible"]
    list_select_related = ["subject"]
