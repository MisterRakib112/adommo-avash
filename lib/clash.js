// Clash detection, run in the browser for INSTANT feedback while the admin fills the form.
// The backend (routine/clash.py) runs the same check again when saving; that one is final.
//
// Two classes clash when they are on the same day, their times overlap,
// and they share the same teacher, room or batch.
import { toMinutes, formatTime } from "@/lib/time";

// 9:00-10:30 and 10:00-11:00 overlap. 9:00-10:30 and 10:30-12:00 do not.
function overlaps(a, b) {
  return toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime);
}

// candidate: { id?, day, startTime, endTime, batch, teacher, room }  (ids are numbers)
// sessions:  the routine from GET /api/routine/sessions/
export function findClashes(candidate, sessions) {
  const messages = [];
  const others = sessions.filter((s) => s.id !== candidate.id && s.day === candidate.day && overlaps(s, candidate));
  for (const s of others) {
    const when = `${formatTime(s.startTime)} - ${formatTime(s.endTime)}`;
    if (s.teacher === candidate.teacher) messages.push(`Teacher clash: ${s.teacherName} already teaches ${s.subjectName} (${s.batchName}) at ${when}.`);
    if (s.room === candidate.room) messages.push(`Room clash: ${s.roomName} is already used by ${s.batchName} at ${when}.`);
    if (s.batch === candidate.batch) messages.push(`Batch clash: ${s.batchName} already has ${s.subjectName} at ${when}.`);
  }
  return messages;
}

// Checks the form fields. Returns { field: "message" } (empty object = valid).
export function validateSession(c) {
  const e = {};
  if (!c.day) e.day = "Select a day";
  if (!c.batch) e.batch = "Select a batch";
  if (!c.subject) e.subject = "Select a subject";
  if (!c.teacher) e.teacher = "Select a teacher";
  if (!c.room) e.room = "Select a room";
  if (!c.startTime) e.startTime = "Enter a start time";
  if (!c.endTime) e.endTime = "Enter an end time";
  if (c.startTime && c.endTime && toMinutes(c.endTime) <= toMinutes(c.startTime)) {
    e.endTime = "End time must be after start time";
  }
  return e;
}
