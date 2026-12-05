// Small helpers for days and times. Times are stored as "HH:MM" (24-hour),
// the same format the backend will send later.

// The coaching center runs Saturday to Thursday. Friday is off.
export const DAYS = [
  { key: "sat", label: "Saturday", short: "Sat", jsDay: 6 },
  { key: "sun", label: "Sunday", short: "Sun", jsDay: 0 },
  { key: "mon", label: "Monday", short: "Mon", jsDay: 1 },
  { key: "tue", label: "Tuesday", short: "Tue", jsDay: 2 },
  { key: "wed", label: "Wednesday", short: "Wed", jsDay: 3 },
  { key: "thu", label: "Thursday", short: "Thu", jsDay: 4 },
];

// "14:30" -> "2:30 PM"
export function formatTime(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

// "14:30" -> 870 (minutes after midnight). Makes times easy to compare.
export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// Key of today, e.g. "mon". Returns null on Friday.
export function todayKey() {
  const jsDay = new Date().getDay();
  return DAYS.find((d) => d.jsDay === jsDay)?.key ?? null;
}

export function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

// Sort class sessions by start time
export function byStartTime(a, b) {
  return toMinutes(a.startTime) - toMinutes(b.startTime);
}

// "2026-12-05T08:00:00" -> "5 Dec, 8:00 am"
export function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true,
  });
}
