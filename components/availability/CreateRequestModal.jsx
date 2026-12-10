"use client";
import { useState } from "react";
import { Modal, Input, Select, Button } from "@/components/ui";
import { DAYS } from "@/lib/time";
import { fieldErrors } from "@/lib/api";

// Form Avash fills in to ask every teacher "are you free?"
// - subjects: from GET /api/subjects/
// - onCreate({ title, note, days, subject }) is called when the form is valid (subject = id or null)
export default function CreateRequestModal({ open, onClose, onCreate, subjects }) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [days, setDays] = useState([]);
  const [subject, setSubject] = useState("");
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  function toggleDay(key) {
    setDays((d) => (d.includes(key) ? d.filter((x) => x !== key) : [...d, key]));
  }

  async function handleSend() {
    const e = {};
    if (title.trim().length < 3) e.title = "Write a short title (at least 3 characters)";
    if (days.length === 0) e.days = "Pick at least one day";
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    // Keep the days in week order (Sat, Sun, ...) even if clicked in another order
    const ordered = DAYS.map((d) => d.key).filter((k) => days.includes(k));
    setSending(true);
    try {
      await onCreate({ title: title.trim(), note: note.trim(), days: ordered, subject: subject ? Number(subject) : null });
    } catch (err) {
      setErrors({ ...fieldErrors(err), form: err.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ask teachers for availability"
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSend} loading={sending}>Send to all teachers</Button>
      </>}
    >
      <div className="space-y-4">
        <Input label="Title" name="title" placeholder="e.g. Extra Physics class for HSC 26"
          value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} />

        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-700">Which days?</p>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => toggleDay(d.key)}
                aria-pressed={days.includes(d.key)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  days.includes(d.key) ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-slate-100"
                }`}
              >
                {d.short}
              </button>
            ))}
          </div>
          {errors.days && <p className="text-xs text-red-600">{errors.days}</p>}
        </div>

        <Select label="Subject needed (optional)" name="subject" value={subject}
          onChange={(e) => setSubject(e.target.value)} placeholder="Any subject"
          options={subjects.map((s) => ({ value: String(s.id), label: s.name }))} />
        {errors.form && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" role="alert">{errors.form}</p>}

        <div className="space-y-1">
          <label htmlFor="note" className="block text-sm font-medium text-slate-700">Note (optional)</label>
          <textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="Why do you need a teacher?"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
      </div>
    </Modal>
  );
}
