"use client";
import { useState } from "react";
import { Modal, Select, Input, Button } from "@/components/ui";
import { DAYS } from "@/lib/time";
import { fieldErrors } from "@/lib/api";
import { findClashes, validateSession } from "@/lib/clash";

// Form for adding or editing one class.
// - initial:  the class being edited, or { day: "sat" } for a new class
// - sessions: the whole routine (for the instant clash check)
// - lists:    { batches, subjects, teachers, rooms } from the API
// - onSave(session) sends it to the server and may throw an ApiError (e.g. a clash found by the server)
export default function ClassFormModal({ open, onClose, initial, sessions, lists, onSave }) {
  const [form, setForm] = useState({
    day: "", batch: "", subject: "", teacher: "", room: "", startTime: "", endTime: "",
    ...initial,
  });
  const [showErrors, setShowErrors] = useState(false);
  const [serverError, setServerError] = useState(null); // { message, clashes, fields }
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(initial?.id);
  const errors = validateSession(form);
  const isComplete = Object.keys(errors).length === 0;
  const clashes = isComplete ? findClashes(form, sessions) : []; // instant check, only when every field is filled

  // Only teachers who teach the chosen subject (TEACHER_SUBJECT in the ERD)
  const teacherOptions = lists.teachers
    .filter((t) => t.isActive && (!form.subject || t.subjects.includes(form.subject)))
    .map((t) => ({ value: String(t.id), label: t.name }));

  function update(field, value) {
    setServerError(null);
    setForm((f) => {
      const next = { ...f, [field]: ["batch", "subject", "teacher", "room"].includes(field) ? (value ? Number(value) : "") : value };
      // Changing the subject clears a teacher who cannot teach it
      if (field === "subject") {
        const t = lists.teachers.find((x) => x.id === f.teacher);
        if (t && !t.subjects.includes(Number(value))) next.teacher = "";
      }
      return next;
    });
  }

  async function handleSave() {
    if (!isComplete) return setShowErrors(true);
    if (clashes.length > 0) return;
    setSaving(true);
    try {
      await onSave(form);
    } catch (err) {
      setServerError({ message: err.message, clashes: err.fields?.clashes ?? [], fields: fieldErrors(err) });
    } finally {
      setSaving(false);
    }
  }

  const err = (field) => (showErrors ? errors[field] : undefined) || serverError?.fields?.[field];
  const allClashes = clashes.length ? clashes : serverError?.clashes ?? [];
  const opts = (list) => list.map((x) => ({ value: String(x.id), label: x.name }));

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit class" : "Add class"}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} disabled={clashes.length > 0} loading={saving}>{isEdit ? "Save changes" : "Add class"}</Button>
      </>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Day" name="day" value={form.day} onChange={(e) => update("day", e.target.value)}
          placeholder="Select day" options={DAYS.map((d) => ({ value: d.key, label: d.label }))} error={err("day")} />
        <Select label="Batch" name="batch" value={String(form.batch)} onChange={(e) => update("batch", e.target.value)}
          placeholder="Select batch" options={opts(lists.batches.filter((b) => b.isActive))} error={err("batch")} />
        <Select label="Subject" name="subject" value={String(form.subject)} onChange={(e) => update("subject", e.target.value)}
          placeholder="Select subject" options={opts(lists.subjects)} error={err("subject")} />
        <Select label="Teacher" name="teacher" value={String(form.teacher)} onChange={(e) => update("teacher", e.target.value)}
          placeholder="Select teacher" options={teacherOptions} error={err("teacher")} />
        <Input label="Start time" name="startTime" type="time" value={form.startTime}
          onChange={(e) => update("startTime", e.target.value)} error={err("startTime")} />
        <Input label="End time" name="endTime" type="time" value={form.endTime}
          onChange={(e) => update("endTime", e.target.value)} error={err("endTime")} />
        <div className="sm:col-span-2">
          <Select label="Room" name="room" value={String(form.room)} onChange={(e) => update("room", e.target.value)}
            placeholder="Select room" options={opts(lists.rooms)} error={err("room")} />
        </div>
      </div>

      {allClashes.length > 0 && (
        <div className="mt-4 rounded-lg border border-danger/30 bg-danger/10 p-3" role="alert">
          <p className="text-sm font-semibold text-danger">Cannot save: this class clashes</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-danger">
            {allClashes.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </div>
      )}
      {serverError && !allClashes.length && Object.keys(serverError.fields).length === 0 && (
        <p className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{serverError.message}</p>
      )}
      {isComplete && allClashes.length === 0 && !serverError && (
        <p className="mt-4 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">No clashes. This class can be saved.</p>
      )}
    </Modal>
  );
}
