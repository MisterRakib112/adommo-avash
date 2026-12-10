"use client";
import { useState } from "react";
import { Button, Badge, Select, Modal, useToast } from "@/components/ui";
import SessionCard from "@/components/routine/SessionCard";
import ClassFormModal from "@/components/routine/ClassFormModal";
import LoadState from "@/components/LoadState";
import { DAYS, byStartTime, formatTime, formatDateTime } from "@/lib/time";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { findClashes } from "@/lib/clash";

// URL: /admin/routine
// The admin edits the DRAFT routine (GET/POST/PATCH/DELETE /api/routine/sessions/).
// Teachers and students only see it after "Publish" (POST /api/routine/publish/).
export default function RoutineBuilderPage() {
  const toast = useToast();
  const sessions = useApi("/routine/sessions/");
  const status = useApi("/routine/status/");
  const batches = useApi("/batches/");
  const subjects = useApi("/subjects/");
  const teachers = useApi("/teachers/");
  const rooms = useApi("/rooms/");

  const [batchFilter, setBatchFilter] = useState("");
  const [form, setForm] = useState(null); // null (closed) or { initial } (open)
  const [toDelete, setToDelete] = useState(null);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [busy, setBusy] = useState(false);

  const all = [sessions, status, batches, subjects, teachers, rooms];
  const loading = all.some((x) => x.loading);
  const error = all.find((x) => x.error)?.error;
  const list = sessions.data ?? [];
  const visible = batchFilter ? list.filter((s) => s.batch === Number(batchFilter)) : list;

  function refresh() {
    sessions.reload();
    status.reload();
  }

  // Throws on error; ClassFormModal shows the message (e.g. a clash the server found)
  async function handleSave(session) {
    const body = { day: session.day, startTime: session.startTime, endTime: session.endTime,
      batch: session.batch, subject: session.subject, teacher: session.teacher, room: session.room };
    if (session.id) await api.patch(`/routine/sessions/${session.id}/`, body);
    else await api.post("/routine/sessions/", body);
    toast(session.id ? "Class updated" : "Class added", "success");
    setForm(null);
    refresh();
  }

  async function run(action, successMessage) {
    setBusy(true);
    try {
      const result = await action();
      toast(typeof successMessage === "function" ? successMessage(result) : successMessage, "success");
      refresh();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Routine builder</h1>
          {status.data && (
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
              {status.data.hasChanges ? <Badge color="yellow">Unpublished changes</Badge> : <Badge color="green">Published</Badge>}
              {status.data.publishedAt ? `Last published ${formatDateTime(status.data.publishedAt)}` : "Never published"}
              {` · ${status.data.sessionCount} classes`}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {status.data?.hasChanges && status.data?.publishedAt && (
            <Button variant="outline" disabled={busy} onClick={() => run(() => api.post("/routine/discard/"), "Changes discarded")}>
              Discard changes
            </Button>
          )}
          <Button variant="secondary" onClick={() => setForm({ initial: { day: "sat", batch: batchFilter ? Number(batchFilter) : "" } })}>
            + Add class
          </Button>
          <Button onClick={() => setConfirmPublish(true)} disabled={!status.data?.hasChanges || busy}>Publish routine</Button>
        </div>
      </div>

      <LoadState loading={loading} error={error} onRetry={() => all.forEach((x) => x.reload())}>
        <div className="max-w-xs">
          <Select label="Show batch" name="batchFilter" value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)}
            placeholder="All batches" options={(batches.data ?? []).map((b) => ({ value: String(b.id), label: b.name }))} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {DAYS.map((d) => {
            const dayList = visible.filter((s) => s.day === d.key).sort(byStartTime);
            return (
              <div key={d.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-700">
                    {d.label} <span className="font-normal text-slate-400">({dayList.length})</span>
                  </p>
                  <button className="text-sm font-medium text-indigo-600 hover:underline"
                    onClick={() => setForm({ initial: { day: d.key, batch: batchFilter ? Number(batchFilter) : "" } })}>
                    + Add
                  </button>
                </div>
                <div className="space-y-2">
                  {dayList.length === 0 && <p className="text-xs text-slate-400">No classes</p>}
                  {dayList.map((s) => (
                    <SessionCard key={s.id} session={s} viewer="admin" compact clash={findClashes(s, list).length > 0}>
                      <button className="text-xs font-medium text-indigo-600 hover:underline" onClick={() => setForm({ initial: s })}>Edit</button>
                      <button className="text-xs font-medium text-red-600 hover:underline" onClick={() => setToDelete(s)}>Delete</button>
                    </SessionCard>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </LoadState>

      {form && (
        <ClassFormModal open initial={form.initial} sessions={list} onClose={() => setForm(null)} onSave={handleSave}
          lists={{ batches: batches.data ?? [], subjects: subjects.data ?? [], teachers: teachers.data ?? [], rooms: rooms.data ?? [] }} />
      )}

      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Delete this class?"
        footer={<>
          <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={() => run(async () => {
            await api.del(`/routine/sessions/${toDelete.id}/`);
            setToDelete(null);
          }, "Class removed")}>Delete</Button>
        </>}>
        {toDelete && (
          <p className="text-sm text-slate-600">
            {toDelete.subjectName} for {toDelete.batchName} on {DAYS.find((d) => d.key === toDelete.day).label},{" "}
            {formatTime(toDelete.startTime)} - {formatTime(toDelete.endTime)}. The change stays a draft until you publish.
          </p>
        )}
      </Modal>

      <Modal open={confirmPublish} onClose={() => setConfirmPublish(false)} title="Publish routine?"
        footer={<>
          <Button variant="outline" onClick={() => setConfirmPublish(false)}>Cancel</Button>
          <Button loading={busy} onClick={() => run(async () => {
            const res = await api.post("/routine/publish/");
            setConfirmPublish(false);
            return res;
          }, (res) => `Routine published. ${res.notified} teachers and students notified.`)}>Publish</Button>
        </>}>
        <p className="text-sm text-slate-600">
          Teachers and students will see the new routine and get a notification. This routine has {list.length} classes.
        </p>
      </Modal>
    </div>
  );
}
