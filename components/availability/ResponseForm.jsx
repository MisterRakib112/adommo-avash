"use client";
import { useState } from "react";
import { Button } from "@/components/ui";
import { DAYS, CLASS_SLOTS, formatTime, toMinutes, byStartTime } from "@/lib/time";

// The teacher's reply to one availability request.
// - request:   the request (its `days` decide which days are shown)
// - existing:  this teacher's earlier reply, if any (so they can change it)
// - myClasses: the teacher's published classes, used to warn about overlaps
// - onSubmit({ status, slots, note }) sends it to the server (async; may throw an ApiError)
//
// While editing, each day is kept as { mode, ranges }:
//   mode = "none" (not free that day) | "whole" (whole day) | "times" (specific ranges)
export default function ResponseForm({ request, existing, myClasses, onSubmit }) {
  const [status, setStatus] = useState(existing?.status ?? "");
  const [note, setNote] = useState(existing?.note ?? "");
  const [dayState, setDayState] = useState(() => toDayState(request.days, existing));
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  function setMode(day, mode) {
    setError(""); // the old message no longer applies
    setDayState((s) => ({
      ...s,
      [day]: { mode, ranges: mode === "times" && s[day].ranges.length === 0 ? [{ start: "", end: "" }] : s[day].ranges },
    }));
  }

  function updateRange(day, index, field, value) {
    setError(""); // the old message no longer applies
    setDayState((s) => ({
      ...s,
      [day]: { ...s[day], ranges: s[day].ranges.map((r, i) => (i === index ? { ...r, [field]: value } : r)) },
    }));
  }

  function addRange(day, start = "", end = "") {
    setError(""); // the old message no longer applies
    setDayState((s) => ({ ...s, [day]: { mode: "times", ranges: [...s[day].ranges.filter((r) => r.start || r.end), { start, end }] } }));
  }

  function removeRange(day, index) {
    setError(""); // the old message no longer applies
    setDayState((s) => {
      const ranges = s[day].ranges.filter((_, i) => i !== index);
      return { ...s, [day]: { mode: ranges.length ? "times" : "none", ranges } };
    });
  }

  function handleSubmit() {
    if (!status) return setError("Choose whether you are free or not.");
    if (status === "not_free") {
      setError("");
      return submit({ status, slots: [], note: note.trim() });
    }
    // status === "free": turn the form state into AVAILABILITY_SLOT rows
    const slots = [];
    for (const day of request.days) {
      const { mode, ranges } = dayState[day];
      if (mode === "whole") slots.push({ day, wholeDay: true });
      if (mode === "times") {
        for (const r of ranges) {
          if (!r.start || !r.end) return setError(`Fill in both times for every range on ${dayLabel(day)}.`);
          if (toMinutes(r.end) <= toMinutes(r.start)) return setError(`On ${dayLabel(day)}, an end time is before its start time.`);
          slots.push({ day, wholeDay: false, startTime: r.start, endTime: r.end });
        }
      }
    }
    if (slots.length === 0) return setError('You chose "I am free", so pick at least one day or time.');
    const overlap = findOverlap(slots);
    if (overlap) return setError(`Two of your time ranges on ${dayLabel(overlap)} overlap. Merge them into one.`);
    setError("");
    submit({ status, slots, note: note.trim() });
  }

  // Send to the server; show its message if it refuses (e.g. the request was closed meanwhile)
  async function submit(values) {
    setSending(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Free / not free */}
      <div className="flex flex-wrap gap-2">
        <ChoiceButton active={status === "free"} color="green" onClick={() => { setStatus("free"); setError(""); }}>I am free</ChoiceButton>
        <ChoiceButton active={status === "not_free"} color="red" onClick={() => { setStatus("not_free"); setError(""); }}>Not free</ChoiceButton>
      </div>

      {status === "free" && (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">For each day, choose when you are free.</p>
          {request.days.map((day) => {
            const { mode, ranges } = dayState[day];
            const classes = myClasses.filter((c) => c.day === day).sort(byStartTime);
            return (
              <div key={day} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{dayLabel(day)}</p>
                  <div className="flex flex-wrap gap-1">
                    {[["none", "Not free"], ["whole", "Whole day"], ["times", "Specific times"]].map(([m, label]) => (
                      <button key={m} type="button" onClick={() => setMode(day, m)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                          mode === m ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {classes.length > 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    Your classes: {classes.map((c) => `${c.subjectName} ${formatTime(c.startTime)}-${formatTime(c.endTime)}`).join(", ")}
                  </p>
                )}

                {mode === "times" && (
                  <div className="mt-3 space-y-2">
                    {ranges.map((r, i) => {
                      const clash = r.start && r.end ? classes.find((c) => overlapsRange(c, r)) : null;
                      return (
                        <div key={i}>
                          <div className="flex flex-wrap items-center gap-2">
                            <input type="time" aria-label={`${dayLabel(day)} start time`} value={r.start}
                              onChange={(e) => updateRange(day, i, "start", e.target.value)}
                              className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
                            <span className="text-sm text-slate-500">to</span>
                            <input type="time" aria-label={`${dayLabel(day)} end time`} value={r.end}
                              onChange={(e) => updateRange(day, i, "end", e.target.value)}
                              className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
                            <button type="button" onClick={() => removeRange(day, i)}
                              className="text-xs font-medium text-red-600 hover:underline">Remove</button>
                          </div>
                          {clash && (
                            <p className="mt-1 text-xs text-amber-700">
                              Note: this overlaps your {clash.subjectName} class ({clash.batchName}).
                            </p>
                          )}
                        </div>
                      );
                    })}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs text-slate-500">Quick add:</span>
                      {CLASS_SLOTS.map(([start, end]) => (
                        <button key={start} type="button" onClick={() => addRange(day, start, end)}
                          className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700 hover:bg-slate-200">
                          {formatTime(start)}-{formatTime(end)}
                        </button>
                      ))}
                      <button type="button" onClick={() => addRange(day)}
                        className="text-xs font-medium text-indigo-600 hover:underline">+ Custom range</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {status && (
        <div className="space-y-1">
          <label htmlFor={`note-${request.id}`} className="block text-sm font-medium text-slate-700">Note for Avash (optional)</label>
          <textarea id={`note-${request.id}`} rows={2} value={note} onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
      )}

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" role="alert">{error}</p>}

      <Button onClick={handleSubmit} loading={sending}>{existing ? "Update reply" : "Send reply"}</Button>
    </div>
  );
}

function ChoiceButton({ active, color, onClick, children }) {
  const on = color === "green" ? "bg-green-600 text-white" : "bg-red-600 text-white";
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
        active ? on : "bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
      }`}>
      {children}
    </button>
  );
}

const dayLabel = (key) => DAYS.find((d) => d.key === key).label;

function overlapsRange(cls, r) {
  return toMinutes(cls.startTime) < toMinutes(r.end) && toMinutes(r.start) < toMinutes(cls.endTime);
}

// Returns the day where two ranges overlap, or null
function findOverlap(slots) {
  const timed = slots.filter((s) => !s.wholeDay);
  for (let i = 0; i < timed.length; i++) {
    for (let j = i + 1; j < timed.length; j++) {
      const a = timed[i], b = timed[j];
      if (a.day === b.day && toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime)) {
        return a.day;
      }
    }
  }
  return null;
}

// Build the editing state from an earlier reply (or empty)
function toDayState(days, existing) {
  const state = {};
  for (const day of days) {
    const slots = existing?.slots.filter((s) => s.day === day) ?? [];
    if (slots.some((s) => s.wholeDay)) state[day] = { mode: "whole", ranges: [] };
    else if (slots.length) state[day] = { mode: "times", ranges: slots.map((s) => ({ start: s.startTime, end: s.endTime })) };
    else state[day] = { mode: "none", ranges: [] };
  }
  return state;
}
