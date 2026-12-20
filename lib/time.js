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

// Milliseconds -> the date and the minutes after midnight in Dhaka (always UTC+6), whatever the phone is set to
export function dhakaClock(ms) {
  const d = new Date(ms + 6 * 60 * 60_000);
  return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

// Minutes after midnight -> the word for "Good ..."
export function partOfDay(minutes) {
  if (minutes >= 17 * 60 || minutes < 4 * 60) return "evening";
  return minutes >= 12 * 60 ? "afternoon" : "morning";
}

// "2026-12-12" -> "12 Dec"  and  "Sat"
export const formatDay = (date) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const weekdayShort = (date) => new Date(date).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });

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

// The usual class time slots, offered as quick picks when a teacher gives availability
export const CLASS_SLOTS = [
  ["09:00", "10:30"],
  ["11:00", "12:30"],
  ["15:00", "16:30"],
  ["17:00", "18:30"],
];

// { wholeDay: false, startTime: "12:00", endTime: "15:00" } -> "12:00 PM - 3:00 PM"
export function formatSlot(slot) {
  return slot.wholeDay ? "Whole day" : `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`;
}

// ISO date from the API -> value for <input type="datetime-local">, in the user's own time zone
export function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// "2026-12-11T10:00:00+06:00" -> "Fri 11 Dec, 10:00 am"
export function formatExamTime(iso) {
  return new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
}

// "2026-12-11T17:30:00+06:00" -> "5:30 pm"
export const formatClock = (iso) => new Date(iso).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });

// "in 25 min", "in 5 h", "tomorrow", "in 2 days" (Dhaka days)
export function timeUntil(ms, now) {
  const min = Math.ceil((ms - now) / 60_000);
  if (min <= 0) return "starting now";
  if (min < 60) return `in ${min} min`;
  if (min < 24 * 60) return `in ${Math.floor(min / 60)} h`;
  const days = Math.round((new Date(dhakaClock(ms).date) - new Date(dhakaClock(now).date)) / 86_400_000);
  return days === 1 ? "tomorrow" : `in ${days} days`;
}
