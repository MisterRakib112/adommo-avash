from rest_framework import viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response

from accounts.permissions import IsAdmin, IsStudent
from progress.views import batch_of

from . import services
from .models import Video, VideoProgress
from .serializers import VideoSerializer, WatchSerializer


class VideoViewSet(viewsets.ModelViewSet):
    """/api/videos/  (admin only)"""

    serializer_class = VideoSerializer
    permission_classes = [IsAdmin]
    queryset = Video.objects.select_related("subject").order_by("-id")


@api_view(["GET"])
@permission_classes([IsStudent])
def student_videos(request):
    """GET /api/student/videos/  -> the videos for this student's level and version, with how far they are"""
    progress = {p.video_id: p for p in VideoProgress.objects.filter(student=request.user)}
    rows = []
    for video in services.videos_for(batch_of(request.user)).select_related("subject"):
        p = progress.get(video.id) or VideoProgress()
        rows.append({"id": video.id, "name": video.name, "subject": video.subject.name, "chapter": video.chapter,
                     "youtube_id": video.youtube_id, "percent": p.percent, "position": p.position,
                     "done": bool(p.done_at), "last_watched_at": p.last_watched_at})
    return Response(rows)


@api_view(["POST"])
@permission_classes([IsStudent])
def student_watch(request, pk):
    """POST /api/student/videos/{id}/watch/  {seconds, ranges: [[from, to]], duration, position}
    -> {percent, position, done, videoMinutes of today}"""
    video = get_object_or_404(services.videos_for(batch_of(request.user)), pk=pk)
    serializer = WatchSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    progress, day = services.watch(request.user, video, **serializer.validated_data)
    return Response({"percent": progress.percent, "position": progress.position, "done": bool(progress.done_at),
                     "video_minutes": day.video_seconds // 60})
