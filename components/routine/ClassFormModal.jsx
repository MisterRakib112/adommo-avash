"use client";
import { useState } from "react";
import { Modal, Select, Input, Button } from "@/components/ui";
import { DAYS } from "@/lib/time";
import { BATCHES } from "@/lib/mockData";
import { SUBJECTS, TEACHERS, ROOMS } from "@/lib/routineMock";
import { findClashes, validateSession } from "@/lib/clash";

// Form for adding or editing one class.
// - initial:  the class being edited, or { day: "sat" } for a new class
// - sessions: the whole routine (needed to check clashes)
// - onSave(session) is called only when there are no errors and no clashes
// The parent gives this component a new `key` each time it opens, so the form starts fresh.
export default function ClassFormModal({ open, onClose, initial, sessions, onSave }) {
  const [form, setForm] = useState({
    day: "", batchId: "", subject: "", teacherId: "", roomId: "", startTime: "", endTime: "",
    ...initial,
  });
  const [showErrors, setShowErrors] = useState(false);

  const isEdit = Boolean(initial?.id);
  const errors = validateSession(form);
  const isComplete = Object.keys(errors).length === 0;
  // Only check clashes once every field is filled in
  const clashes = isComplete ? findClashes(form, sessions) : [];

  // Only show teachers who teach the chosen subject
  const teacherOptions = TEACHERS.filter((t) => !form.subject || t.subjects.includes(form.subject)).map(
    (t) => ({ value: String(t.id), label: t.name })
  );

  function update(field, value) {
    setForm((f) => {
      const next = { ...f, [field]: value };
      if (field === "teacherId") next.teacherId = value ? Number(value) : "";
      // Changing the subject clears a teacher who cannot teach it
      if (field === "subject") {
        const t = TEACHERS.find((x) => x.id === f.teacherId);
        if (t && !t.subjects.includes(value)) next.teacherId = "";
      }
      return next;
    });
  }

  function handleSave() {
    if (!isComplete) {
      setShowErrors(true);
      return;
    }
    if (clashes.length > 0) return;
    onSave(form);
  }

  const err = (field) => (showErrors ? errors[field] : undefined);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit class" : "Add class"}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={clashes.length > 0}>
            {isEdit ? "Save changes" : "Add class"}
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Day" name="day" value={form.day} onChange={(e) => update("day", e.target.value)}
          placeholder="Select day" options={DAYS.map((d) => ({ value: d.key, label: d.label }))} error={err("day")} />
        <Select label="Batch" name="batchId" value={form.batchId} onChange={(e) => update("batchId", e.target.value)}
          placeholder="Select batch" options={BATCHES} error={err("batchId")} />
        <Select label="Subject" name="subject" value={form.subject} onChange={(e) => update("subject", e.target.value)}
          placeholder="Select subject" options={SUBJECTS.map((s) => ({ value: s, label: s }))} error={err("subject")} />
        <Select label="Teacher" name="teacherId" value={String(form.teacherId)} onChange={(e) => update("teacherId", e.target.value)}
          placeholder="Select teacher" options={teacherOptions} error={err("teacherId")} />
        <Input label="Start time" name="startTime" type="time" value={form.startTime}
          onChange={(e) => update("startTime", e.target.value)} error={err("startTime")} />
        <Input label="End time" name="endTime" type="time" value={form.endTime}
          onChange={(e) => update("endTime", e.target.value)} error={err("endTime")} />
        <div className="sm:col-span-2">
          <Select label="Room" name="roomId" value={form.roomId} onChange={(e) => update("roomId", e.target.value)}
            placeholder="Select room" options={ROOMS.map((r) => ({ value: r.id, label: r.name }))} error={err("roomId")} />
        </div>
      </div>

      {clashes.length > 0 && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3" role="alert">
          <p className="text-sm font-semibold text-red-700">Cannot save: this class clashes</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-red-700">
            {clashes.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </div>
      )}
      {isComplete && clashes.length === 0 && (
        <p className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">No clashes. This class can be saved.</p>
      )}
    </Modal>
  );
}
