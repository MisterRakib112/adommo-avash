// FAKE routine data. Each object is one CLASS_SESSION from the ERD.
// Later these come from the backend, e.g. GET /api/routine?batch=hsc26-a
import { BATCHES } from "@/lib/mockData";

export const TEACHERS = [
  { id: 2, name: "Mr. Karim" }, // the demo teacher account (01700000002)
  { id: 4, name: "Ms. Nusrat" },
  { id: 5, name: "Mr. Hasan" },
  { id: 6, name: "Ms. Farzana" },
];

export const ROOMS = [
  { id: "r101", name: "Room 101" },
  { id: "r102", name: "Room 102" },
  { id: "lab1", name: "ICT Lab" },
];

// When Avash last published the routine (shown on the page)
export const ROUTINE_META = { publishedAt: "2026-12-05T08:00:00", weekStart: "2026-12-05" };

// The four class time slots used in this demo
const SLOTS = {
  A: ["09:00", "10:30"],
  B: ["11:00", "12:30"],
  C: ["15:00", "16:30"],
  D: ["17:00", "18:30"],
};

// Short helper so the list below stays readable.
// s("sat", "A", "hsc26-a", "Physics", 2, "r101") creates one class session.
let nextId = 1;
function s(day, slot, batchId, subject, teacherId, roomId) {
  return {
    id: nextId++,
    day,
    startTime: SLOTS[slot][0],
    endTime: SLOTS[slot][1],
    batchId,
    subject,
    teacherId,
    roomId,
  };
}

export const CLASS_SESSIONS = [
  s("sat", "A", "hsc26-a", "Physics", 2, "r101"),
  s("sat", "B", "hsc26-a", "Higher Math", 4, "r101"),
  s("sat", "A", "hsc26-b", "Higher Math", 4, "r102"),
  s("sat", "B", "hsc26-b", "Physics", 2, "r102"),
  s("sat", "C", "hsc27-a", "ICT", 2, "lab1"),
  s("sat", "C", "ssc26-a", "Chemistry", 5, "r101"),

  s("sun", "A", "hsc26-a", "Chemistry", 5, "r101"),
  s("sun", "C", "hsc26-a", "ICT", 2, "lab1"),
  s("sun", "A", "hsc26-b", "English", 6, "r102"),
  s("sun", "B", "hsc27-a", "Physics", 2, "r101"),
  s("sun", "D", "ssc26-a", "Higher Math", 4, "r102"),

  s("mon", "A", "hsc26-a", "Higher Math", 4, "r101"),
  s("mon", "B", "hsc26-a", "English", 6, "r101"),
  s("mon", "B", "hsc26-b", "Chemistry", 5, "r102"),
  s("mon", "C", "hsc27-a", "Higher Math", 4, "r101"),
  s("mon", "C", "ssc26-a", "Physics", 2, "r102"),

  s("tue", "B", "hsc26-a", "Physics", 2, "r101"),
  s("tue", "A", "hsc26-b", "ICT", 2, "lab1"),
  s("tue", "C", "hsc26-b", "Higher Math", 4, "r102"),
  s("tue", "A", "hsc27-a", "Chemistry", 5, "r101"),
  s("tue", "D", "ssc26-a", "English", 6, "r101"),

  s("wed", "A", "hsc26-a", "Chemistry", 5, "r101"),
  s("wed", "C", "hsc26-a", "Higher Math", 4, "r101"),
  s("wed", "B", "hsc26-b", "Physics", 2, "r102"),
  s("wed", "B", "hsc27-a", "English", 6, "r101"),
  s("wed", "C", "ssc26-a", "Chemistry", 5, "r102"),

  s("thu", "B", "hsc26-a", "ICT", 2, "lab1"),
  s("thu", "A", "hsc26-b", "English", 6, "r102"),
  s("thu", "A", "hsc27-a", "Physics", 2, "r101"),
  s("thu", "C", "ssc26-a", "Higher Math", 4, "r101"),
];

// Lookup helpers: turn an id into a name for display
export const teacherName = (id) => TEACHERS.find((t) => t.id === id)?.name ?? "Unknown teacher";
export const roomName = (id) => ROOMS.find((r) => r.id === id)?.name ?? "Unknown room";
export const batchName = (id) => BATCHES.find((b) => b.value === id)?.label ?? id;

// Which classes should this user see?
// admin -> all, teacher -> the classes they teach, student -> their batch's classes
export function getSessionsForUser(user) {
  if (!user) return [];
  if (user.role === "admin") return CLASS_SESSIONS;
  if (user.role === "teacher") return CLASS_SESSIONS.filter((c) => c.teacherId === user.id);
  return CLASS_SESSIONS.filter((c) => c.batchId === user.batch);
}
