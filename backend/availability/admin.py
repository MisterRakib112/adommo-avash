from django.contrib import admin

from .models import AvailabilityRequest, AvailabilityResponse, AvailabilitySlot

admin.site.register([AvailabilityRequest, AvailabilityResponse, AvailabilitySlot])
