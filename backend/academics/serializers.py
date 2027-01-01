from rest_framework import serializers

from .models import Batch, Room, Subject


class SubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = ["id", "name", "for_ssc", "for_hsc"]


class BatchSerializer(serializers.ModelSerializer):
    student_count = serializers.IntegerField(read_only=True)  # left out unless the view adds it (admin only)

    class Meta:
        model = Batch
        fields = ["id", "name", "level", "version", "is_active", "student_count"]


class RoomSerializer(serializers.ModelSerializer):
    class Meta:
        model = Room
        fields = ["id", "name", "capacity"]
