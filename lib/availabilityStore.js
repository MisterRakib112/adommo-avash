// Saves availability requests and replies in the browser (localStorage).
// Later these become API calls:
//   createRequest() -> POST /api/availability/requests   (server notifies every teacher)
//   saveResponse()  -> PUT  /api/availability/requests/:id/response
//   closeRequest()  -> PATCH /api/availability/requests/:id
import { useEffect, useState } from "react";
import { INITIAL_REQUESTS, INITIAL_RESPONSES } from "@/lib/availabilityMock";
import { formatTime } from "@/lib/time";

const KEY = "avash_availability";
const CHANGE_EVENT = "avash-availability-change";

export function loadAvailability() {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
  }
  return { requests: INITIAL_REQUESTS, responses: INITIAL_RESPONSES };
}

function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {}
  // Tell other components on this page that the data changed
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const nextId = (list) => Math.max(0, ...list.map((x) => x.id)) + 1;

export function createRequest({ title, note, days, subject }, adminId) {
  const data = loadAvailability();
  const request = {
    id: nextId(data.requests),
    title, note, days, subject,
    createdBy: adminId,
    createdAt: new Date().toISOString(),
    status: "open",
  };
  save({ ...data, requests: [request, ...data.requests] });
  return request;
}

export function closeRequest(requestId) {
  const data = loadAvailability();
  save({
    ...data,
    requests: data.requests.map((r) => (r.id === requestId ? { ...r, status: "closed" } : r)),
  });
}

// Adds or replaces this teacher's reply (one reply per teacher per request)
export function saveResponse(requestId, teacherId, { status, slots, note }) {
  const data = loadAvailability();
  const existing = data.responses.find((r) => r.requestId === requestId && r.teacherId === teacherId);
  const response = {
    id: existing?.id ?? nextId(data.responses),
    requestId, teacherId, status, slots, note,
    respondedAt: new Date().toISOString(),
  };
  const others = data.responses.filter((r) => r !== existing);
  save({ ...data, responses: [...others, response] });
  return response;
}

export function getResponse(data, requestId, teacherId) {
  return data.responses.find((r) => r.requestId === requestId && r.teacherId === teacherId);
}

// Open requests this teacher has not answered yet
export function pendingRequestsFor(data, teacherId) {
  return data.requests.filter((r) => r.status === "open" && !getResponse(data, r.id, teacherId));
}

// { day: "sun", wholeDay: false, startTime: "12:00", endTime: "15:00" } -> "12:00 PM - 3:00 PM"
export function formatSlot(slot) {
  return slot.wholeDay ? "Whole day" : `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`;
}

// React hook: returns the data and updates the component when it changes.
// The "storage" event fires when ANOTHER browser tab changes localStorage, so the
// admin's table updates live while a teacher replies in a second tab.
export function useAvailability() {
  const [data, setData] = useState(() => loadAvailability());
  useEffect(() => {
    const reload = () => setData(loadAvailability());
    window.addEventListener("storage", reload);
    window.addEventListener(CHANGE_EVENT, reload);
    return () => {
      window.removeEventListener("storage", reload);
      window.removeEventListener(CHANGE_EVENT, reload);
    };
  }, []);
  return data;
}
