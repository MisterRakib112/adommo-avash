from rest_framework import serializers
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "title", "body", "link", "is_read", "created_at"]


@api_view(["GET"])
def my_notifications(request):
    """GET /api/notifications/  -> latest 30 + unread count"""
    qs = request.user.notifications.all()
    return Response({
        "unread": qs.filter(is_read=False).count(),
        "items": NotificationSerializer(qs[:30], many=True).data,
    })


@api_view(["POST"])
def mark_all_read(request):
    """POST /api/notifications/read-all/"""
    request.user.notifications.filter(is_read=False).update(is_read=True)
    return Response({"unread": 0})
