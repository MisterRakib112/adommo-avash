"""Clash detection. Two classes clash when they are on the same day, their times overlap,
and they share the same teacher, room or batch.

Overlap rule: A and B overlap when A.start < B.end and B.start < A.end.
9:00-10:30 and 10:30-12:00 do NOT overlap (back-to-back classes are fine).
The frontend shows the same check live, but this server check is the one that counts,
because a browser check can be skipped.
"""
from .models import ClassSession


def find_clashes(day, start_time, end_time, teacher, room, batch, exclude_id=None):
    others = ClassSession.objects.filter(day=day, start_time__lt=end_time, end_time__gt=start_time).select_related(
        "teacher", "room", "batch", "subject"
    )
    if exclude_id:
        others = others.exclude(id=exclude_id)

    messages = []
    for s in others:
        when = f"{s.start_time:%H:%M}-{s.end_time:%H:%M}"
        if s.teacher_id == teacher.id:
            messages.append(f"Teacher clash: {s.teacher.name} already teaches {s.subject.name} ({s.batch.name}) at {when}.")
        if s.room_id == room.id:
            messages.append(f"Room clash: {s.room.name} is already used by {s.batch.name} at {when}.")
        if s.batch_id == batch.id:
            messages.append(f"Batch clash: {s.batch.name} already has {s.subject.name} at {when}.")
    return messages
