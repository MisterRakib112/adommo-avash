import re
from urllib.error import HTTPError
from urllib.request import urlopen

from rest_framework import serializers

from .models import Video

YOUTUBE_LINK = re.compile(r"(?:youtu\.be/|youtube(?:-nocookie)?\.com/(?:watch\?(?:[^#\s]*&)?v=|embed/|shorts/|live/))([\w-]{11})(?![\w-])", re.ASCII)


def can_be_embedded(youtube_id):
    """Ask YouTube. False only when it clearly says no; if it does not answer, the admin can still save."""
    try:
        urlopen(f"https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v={youtube_id}", timeout=5).close()
    except HTTPError as err:
        return err.code not in (400, 401, 404)
    except OSError:
        pass
    return True


class VideoSerializer(serializers.ModelSerializer):
    """Admin: the videos on /admin/videos."""

    url = serializers.CharField()
    subject_name = serializers.CharField(source="subject.name", read_only=True)

    class Meta:
        model = Video
        fields = ["id", "name", "url", "youtube_id", "level", "version", "subject", "subject_name", "chapter", "is_visible"]
        read_only_fields = ["youtube_id"]

    def validate_url(self, url):
        match = YOUTUBE_LINK.search(url)
        if not match:
            raise serializers.ValidationError("Paste a YouTube video link, for example https://youtu.be/abc123def45")
        youtube_id = match[1]
        if youtube_id != getattr(self.instance, "youtube_id", None) and not can_be_embedded(youtube_id):
            raise serializers.ValidationError("YouTube cannot show this video here. Check the link, and that the video is public or unlisted and embedding is allowed.")
        return youtube_id

    def validate(self, attrs):
        if "url" in attrs:
            attrs["youtube_id"] = attrs.pop("url")
        get = lambda f: attrs.get(f, getattr(self.instance, f, None))
        level, subject = get("level"), get("subject")
        if not (subject.for_ssc if level == "ssc" else subject.for_hsc):
            raise serializers.ValidationError({"subject": f"{subject.name} is not taught at {level.upper()}."})
        same = Video.objects.filter(level=level, youtube_id=get("youtube_id")).exclude(pk=getattr(self.instance, "pk", None)).first()
        if same:
            raise serializers.ValidationError({"url": f"This video is already in the list: {same.name}"})
        return attrs

    def update(self, video, data):
        if data.get("youtube_id", video.youtube_id) != video.youtube_id:
            video.progress.all().delete()  # another video now, so nobody has watched it yet
        return super().update(video, data)


class WatchSerializer(serializers.Serializer):
    """What the player reports. The services cap the seconds."""

    seconds = serializers.IntegerField(min_value=0)
    duration = serializers.IntegerField(min_value=1, max_value=12 * 60 * 60)
    position = serializers.IntegerField(min_value=0)
    ranges = serializers.ListField(max_length=50, child=serializers.ListField(child=serializers.FloatField(), min_length=2, max_length=2))
