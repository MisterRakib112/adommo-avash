from django.db import transaction
from rest_framework import serializers

from routine.models import Day

from .models import AvailabilityRequest, AvailabilityResponse, AvailabilitySlot


class SlotSerializer(serializers.ModelSerializer):
    class Meta:
        model = AvailabilitySlot
        fields = ["day", "whole_day", "start_time", "end_time"]

    def validate(self, attrs):
        attrs.setdefault("whole_day", False)
        if not attrs["whole_day"]:
            start, end = attrs.get("start_time"), attrs.get("end_time")
            if not start or not end:
                raise serializers.ValidationError("Give both a start and an end time, or choose whole day.")
            if end <= start:
                raise serializers.ValidationError("End time must be after start time.")
        else:
            attrs["start_time"] = attrs["end_time"] = None
        return attrs


class ResponseSerializer(serializers.ModelSerializer):
    teacher_name = serializers.CharField(source="teacher.name", read_only=True)
    slots = SlotSerializer(many=True, required=False)

    class Meta:
        model = AvailabilityResponse
        fields = ["id", "teacher", "teacher_name", "status", "note", "responded_at", "slots"]
        read_only_fields = ["teacher", "responded_at"]

    def validate(self, attrs):
        request_obj = self.context["availability_request"]
        slots = attrs.get("slots", [])
        if attrs["status"] == AvailabilityResponse.Status.NOT_FREE:
            attrs["slots"] = []
            return attrs
        if not slots:
            raise serializers.ValidationError({"slots": "You chose free, so pick at least one day or time."})
        for s in slots:
            if s["day"] not in request_obj.days:
                raise serializers.ValidationError({"slots": f"{s['day']} is not one of the requested days."})
        # Two time ranges on the same day must not overlap
        timed = [s for s in slots if not s["whole_day"]]
        for i, a in enumerate(timed):
            for b in timed[i + 1:]:
                if a["day"] == b["day"] and a["start_time"] < b["end_time"] and b["start_time"] < a["end_time"]:
                    raise serializers.ValidationError({"slots": "Two of your time ranges on the same day overlap."})
        return attrs

    @transaction.atomic
    def save_for(self, teacher):
        """Create or replace this teacher's reply."""
        data = self.validated_data
        response, _ = AvailabilityResponse.objects.update_or_create(
            request=self.context["availability_request"], teacher=teacher,
            defaults={"status": data["status"], "note": data.get("note", "")},
        )
        response.slots.all().delete()
        AvailabilitySlot.objects.bulk_create([AvailabilitySlot(response=response, **s) for s in data.get("slots", [])])
        return response


class RequestSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source="subject.name", read_only=True, default="")
    responses = serializers.SerializerMethodField()
    days = serializers.ListField(child=serializers.ChoiceField(choices=Day.choices), allow_empty=False)

    class Meta:
        model = AvailabilityRequest
        fields = ["id", "title", "note", "days", "subject", "subject_name", "status", "created_at", "responses"]
        read_only_fields = ["status", "created_at"]

    def validate_days(self, days):
        order = [d.value for d in Day]
        return sorted(set(days), key=order.index)  # week order, no duplicates

    def get_responses(self, obj):
        """The admin sees every reply; a teacher only sees their own."""
        user = self.context["request"].user
        qs = obj.responses.select_related("teacher").prefetch_related("slots")
        if user.role != "admin":
            qs = qs.filter(teacher=user)
        return ResponseSerializer(qs, many=True).data
