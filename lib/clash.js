// Clash detection for the routine builder.
// Two classes clash when they are on the same day, their times overlap,
// and they share the same teacher, room or batch.
import { toMinutes, formatTime } from "@/lib/time";
import { teacherName, roomName, batchName } from "@/lib/routineMock";

// 9:00-10:30 and 10:00-11:00 overlap. 9:00-10:30 and 10:30-12:00 do not.
function overlaps(a, b) {
  return toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime);
}

// Returns a list of clash messages (empty list = no clash).
// `candidate` is the class being added or edited; `sessions` is the whole routine.
export function findClashes(candidate, sessions) {
  const messages = [];
  const others = sessions.filter(
    (s) => s.id !== candidate.id && s.day === candidate.day && overlaps(s, candidate)
  );

  for (const s of others) {
    const when = `${formatTime(s.startTime)} - ${formatTime(s.endTime)}`;
    if (s.teacherId === candidate.teacherId) {
      messages.push(`Teacher clash: ${teacherName(s.teacherId)} already teaches ${s.subject} (${batchName(s.batchId)}) at ${when}.`);
    }
    if (s.roomId === candidate.roomId) {
      messages.push(`Room clash: ${roomName(s.roomId)} is already used by ${batchName(s.batchId)} at ${when}.`);
    }
    if (s.batchId === candidate.batchId) {
      messages.push(`Batch clash: ${batchName(s.batchId)} already has ${s.subject} at ${when}.`);
    }
  }
  return messages;
}

// Checks the form fields. Returns { field: "message" } (empty object = valid).
export function validateSession(c) {
  const e = {};
  if (!c.day) e.day = "Select a day";
  if (!c.batchId) e.batchId = "Select a batch";
  if (!c.subject) e.subject = "Select a subject";
  if (!c.teacherId) e.teacherId = "Select a teacher";
  if (!c.roomId) e.roomId = "Select a room";
  if (!c.startTime) e.startTime = "Enter a start time";
  if (!c.endTime) e.endTime = "Enter an end time";
  if (c.startTime && c.endTime && toMinutes(c.endTime) <= toMinutes(c.startTime)) {
    e.endTime = "End time must be after start time";
  }
  return e;
}
