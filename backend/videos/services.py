"""The rules for watching videos. Only time that was really played counts; a video is done at 90% of its length."""
from django.db import transaction
from django.db.models import Max
from django.utils import timezone

from progress.services import MAX_BEAT_SECONDS, MAX_DAY_SECONDS, lock_day, record_activity

from .models import Video, VideoProgress

DONE_PERCENT = 90


def videos_for(batch):
    if not batch:
        return Video.objects.none()
    return Video.objects.filter(level=batch.level, version__in=[batch.version, Video.Version.BOTH], is_visible=True)


def merge(ranges):
    """Sorted, with overlapping or touching parts joined, so a part watched twice counts once."""
    merged = []
    for start, end in sorted(ranges):
        if merged and start <= merged[-1][1] + 1:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged


@transaction.atomic
def watch(student, video, *, seconds, ranges, duration, position):
    """Save what was played since the last report. Like the heartbeat, never more time than really passed,
    over all videos together, so two open players cannot count twice."""
    now = timezone.now()
    day = lock_day(student, timezone.localdate(now))
    last = VideoProgress.objects.filter(student=student).aggregate(last=Max("last_watched_at"))["last"]
    passed = round((now - last).total_seconds()) if last else MAX_BEAT_SECONDS
    seconds = max(0, min(seconds, MAX_BEAT_SECONDS, passed, MAX_DAY_SECONDS - day.video_seconds))

    progress, _ = VideoProgress.objects.get_or_create(student=student, video=video)
    progress.duration = duration
    progress.position = min(position, duration)
    new = [[max(0, start), min(end, duration)] for start, end in ranges]
    progress.ranges = merge(progress.ranges + [r for r in new if r[1] > r[0]])
    progress.last_watched_at = now
    if not progress.done_at and progress.percent >= DONE_PERCENT:
        progress.done_at = now
    progress.save()
    return progress, record_activity(student, video_seconds=seconds)


def continue_watching(student, batch):
    """The last video the student started and did not finish, or None."""
    progress = (VideoProgress.objects.filter(student=student, done_at=None, video__in=videos_for(batch))
                .select_related("video__subject").order_by("-last_watched_at").first())
    return progress and {"id": progress.video_id, "name": progress.video.name, "subject": progress.video.subject.name,
                         "youtube_id": progress.video.youtube_id, "percent": progress.percent}
