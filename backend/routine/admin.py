from django.contrib import admin

from .models import ClassSession, RoutinePublication

admin.site.register([ClassSession, RoutinePublication])
