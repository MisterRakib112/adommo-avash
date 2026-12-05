"use client";
import { useState } from "react";
import { Button, Badge, Select, Modal, useToast } from "@/components/ui";
import SessionCard from "@/components/routine/SessionCard";
import ClassFormModal from "@/components/routine/ClassFormModal";
import { DAYS, byStartTime, formatTime, formatDateTime } from "@/lib/time";
import { BATCHES } from "@/lib/mockData";
import { batchName } from "@/lib/routineMock";
import { loadDraft, loadPublished, saveDraft, discardDraft, publishDraft } from "@/lib/routineStore";
import { findClashes } from "@/lib/clash";

// URL: /admin/routine
export default function RoutineBuilderPage() {
  const toast = useToast();
  const [sessions, setSessions] = useState(() => loadDraft()); // the draft being edited
  const [published, setPublished] = useState(() => loadPublished());
  const [batchFilter, setBatchFilter] = useState("");

  // form = null (closed) or { key, initial } (open)
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [confirmPublish, setConfirmPublish] = useState(false);

  const hasChanges = JSON.stringify(sessions) !== JSON.stringify(published.sessions);
  const visible = batchFilter ? sessions.filter((s) => s.batchId === batchFilter) : sessions;

  // Every change goes through here, so the draft is always saved
  function updateSessions(next) {
    setSessions(next);
    saveDraft(next);
  }

  function openForm(initial) {
    setForm({ key: Date.now(), initial });
  }

  function handleSave(session) {
    if (session.id) {
      updateSessions(sessions.map((s) => (s.id === session.id ? session : s)));
      toast("Class updated", "success");
    } else {
      const id = Math.max(0, ...sessions.map((s) => s.id)) + 1;
      updateSessions([...sessions, { ...session, id }]);
      toast("Class added", "success");
    }
    setForm(null);
  }

  function handleDelete() {
    updateSessions(sessions.filter((s) => s.id !== toDelete.id));
    setToDelete(null);
    toast("Class removed", "info");
  }

  function handleDiscard() {
    discardDraft();
    setSessions(published.sessions);
    toast("Changes discarded", "info");
  }

  function handlePublish() {
    const result = publishDraft(sessions);
    setPublished(result);
    setConfirmPublish(false);
    const teachers = new Set(sessions.map((s) => s.teacherId)).size;
    const batches = new Set(sessions.map((s) => s.batchId)).size;
    // Demo only: the real backend will send push notifications here
    toast(`Routine published. ${teachers} teachers and ${batches} batches notified (demo).`, "success");
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Routine builder</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            {hasChanges ? <Badge color="yellow">Unpublished changes</Badge> : <Badge color="green">Published</Badge>}
            Last published {formatDateTime(published.publishedAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasChanges && <Button variant="outline" onClick={handleDiscard}>Discard changes</Button>}
          <Button variant="secondary" onClick={() => openForm({ day: "sat", batchId: batchFilter })}>+ Add class</Button>
          <Button onClick={() => setConfirmPublish(true)} disabled={!hasChanges}>Publish routine</Button>
        </div>
      </div>

      <div className="max-w-xs">
        <Select label="Show batch" name="batchFilter" value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)}
          placeholder="All batches" options={BATCHES} />
      </div>

      {/* Week grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {DAYS.map((d) => {
          const list = visible.filter((s) => s.day === d.key).sort(byStartTime);
          return (
            <div key={d.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">
                  {d.label} <span className="font-normal text-slate-400">({list.length})</span>
                </p>
                <button className="text-sm font-medium text-indigo-600 hover:underline"
                  onClick={() => openForm({ day: d.key, batchId: batchFilter })}>
                  + Add
                </button>
              </div>
              <div className="space-y-2">
                {list.length === 0 && <p className="text-xs text-slate-400">No classes</p>}
                {list.map((s) => (
                  <SessionCard key={s.id} session={s} viewer="admin" compact clash={findClashes(s, sessions).length > 0}>
                    <button className="text-xs font-medium text-indigo-600 hover:underline" onClick={() => openForm(s)}>Edit</button>
                    <button className="text-xs font-medium text-red-600 hover:underline" onClick={() => setToDelete(s)}>Delete</button>
                  </SessionCard>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / edit form */}
      {form && (
        <ClassFormModal key={form.key} open initial={form.initial} sessions={sessions}
          onClose={() => setForm(null)} onSave={handleSave} />
      )}

      {/* Delete confirmation */}
      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Delete this class?"
        footer={<>
          <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete}>Delete</Button>
        </>}>
        {toDelete && (
          <p className="text-sm text-slate-600">
            {toDelete.subject} for {batchName(toDelete.batchId)} on {DAYS.find((d) => d.key === toDelete.day).label},{" "}
            {formatTime(toDelete.startTime)} - {formatTime(toDelete.endTime)}. The change is saved as a draft until you publish.
          </p>
        )}
      </Modal>

      {/* Publish confirmation */}
      <Modal open={confirmPublish} onClose={() => setConfirmPublish(false)} title="Publish routine?"
        footer={<>
          <Button variant="outline" onClick={() => setConfirmPublish(false)}>Cancel</Button>
          <Button onClick={handlePublish}>Publish</Button>
        </>}>
        <p className="text-sm text-slate-600">
          Teachers and students will see the new routine and get a notification. This routine has {sessions.length} classes.
        </p>
      </Modal>
    </div>
  );
}
