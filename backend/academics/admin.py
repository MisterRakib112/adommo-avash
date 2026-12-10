from django.contrib import admin

from .models import Batch, Room, Subject

admin.site.register([Batch, Subject, Room])
