"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Button, Modal, Table, useToast } from "@/components/ui";
import LoadState from "@/components/LoadState";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { formatExamTime } from "@/lib/time";
import { VERSIONS } from "@/lib/questionConfig";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "published", label: "Published" },
];

// URL: /admin/exams   (API: /api/exams/)
export default function ExamsPage() {
  const toast = useToast();
  const router = useRouter();
  const { data, loading, error, reload } = useApi("/exams/");
  const [status, setStatus] = useState("");
  const [toPublish, setToPublish] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const rows = (data ?? []).filter((e) => !status || e.status === status);

  async function run(action, done) {
    setBusy(true);
    try {
      const result = await action();
      toast(done(result), "success");
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
      setToPublish(null);
      setToDelete(null);
    }
  }

  const columns = [
    {
      key: "title",
      header: "Exam",
      render: (e) => (
        <div>
          <p className="font-medium text-slate-900">{e.title}</p>
          <p className="text-xs text-slate-500">
            {e.kind[0].toUpperCase() + e.kind.slice(1)} · {e.subject} · {e.level.toUpperCase()} {VERSIONS.find((v) => v.value === e.version)?.short}
          </p>
        </div>
      ),
    },
    { key: "batchNames", header: "Batches", render: (e) => e.batchNames.join(", ") },
    { key: "startAt", header: "Starts", render: (e) => <span className="whitespace-nowrap">{formatExamTime(e.startAt)}</span> },
    { key: "durationMinutes", header: "Time", render: (e) => `${e.durationMinutes} min` },
    { key: "questions", header: "Questions", render: (e) => `${e.questions.length} (${e.totalMarks} marks)` },
    { key: "status", header: "Status", render: (e) => <Badge color={e.status === "published" ? "green" : "yellow"}>{e.status === "published" ? "Published" : "Draft"}</Badge> },
    {
      key: "actions",
      header: "",
      render: (e) =>
        e.status === "draft" ? (
          <div className="flex justify-end gap-3 whitespace-nowrap">
            <Link href={`/admin/exams/${e.id}`} className="text-sm font-medium text-indigo-600 hover:underline">Edit</Link>
            <button className="text-sm font-medium text-green-700 hover:underline" onClick={() => setToPublish(e)}>Publish</button>
            <button className="text-sm font-medium text-red-600 hover:underline" onClick={() => setToDelete(e)}>Delete</button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Locked</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Exams</h1>
          <p className="text-sm text-slate-500">Build an exam from the question bank, then publish it to notify the students of its batches.</p>
        </div>
        <Button onClick={() => router.push("/admin/exams/new")}>+ New exam</Button>
      </div>

      <div className="flex gap-2">
        {STATUS_TABS.map((t) => (
          <button key={t.value} aria-pressed={status === t.value} onClick={() => setStatus(t.value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${status === t.value ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"}`}>
            {t.label} <span className={status === t.value ? "text-indigo-100" : "text-slate-400"}>{(data ?? []).filter((e) => !t.value || e.status === t.value).length}</span>
          </button>
        ))}
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        <Table columns={columns} rows={rows} emptyText="No exams yet. Click + New exam to create one." />
      </LoadState>

      <Modal open={Boolean(toPublish)} onClose={() => setToPublish(null)} title="Publish this exam?"
        footer={<>
          <Button variant="outline" onClick={() => setToPublish(null)}>Cancel</Button>
          <Button loading={busy} onClick={() => run(() => api.post(`/exams/${toPublish.id}/publish/`), (r) => `Exam published. ${r.notified} ${r.notified === 1 ? "student" : "students"} notified.`)}>
            Publish
          </Button>
        </>}>
        {toPublish && (
          <p className="text-sm text-slate-600">
            <b>{toPublish.title}</b> ({toPublish.questions.length} questions, {toPublish.durationMinutes} minutes) will be shown to{" "}
            {toPublish.batchNames.join(", ")} from {formatExamTime(toPublish.startAt)}. After publishing it cannot be changed.
          </p>
        )}
      </Modal>

      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Delete this draft?"
        footer={<>
          <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={() => run(() => api.del(`/exams/${toDelete.id}/`), () => "Exam deleted")}>Delete</Button>
        </>}>
        <p className="text-sm text-slate-600">{toDelete?.title} will be removed. The questions stay in the bank.</p>
      </Modal>
    </div>
  );
}
