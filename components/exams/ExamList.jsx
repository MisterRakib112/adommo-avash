"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Button, Modal, Table, useToast } from "@/components/ui";
import LoadState from "@/components/shared/LoadState";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { formatExamTime } from "@/lib/time";
import { VERSIONS } from "@/lib/questionConfig";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "published", label: "Published" },
];

// The exam list. Used by app/admin/exams (all exams) and app/teacher/exams (the server sends only their own).
// basePath: "/admin/exams" or "/teacher/exams"
export default function ExamList({ basePath }) {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const { data, loading, error, reload } = useApi("/exams/");
  const [status, setStatus] = useState("");
  const [toPublish, setToPublish] = useState(null);
  const [toDraft, setToDraft] = useState(null);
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
      setToDraft(null);
      setToDelete(null);
    }
  }

  const actions = (e) =>
    e.status === "draft" ? (
      <div className="flex gap-3 whitespace-nowrap">
        <Link href={`${basePath}/${e.id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">Edit</Link>
        <button className="min-h-11 text-sm font-medium text-success hover:underline" onClick={() => setToPublish(e)}>Publish</button>
        <button className="min-h-11 text-sm font-medium text-danger hover:underline" onClick={() => setToDelete(e)}>Delete</button>
      </div>
    ) : e.taken ? (
      <span className="text-xs text-muted">Locked, students took it</span>
    ) : (
      <button className="min-h-11 whitespace-nowrap text-sm font-medium text-accent hover:underline" onClick={() => setToDraft(e)}>Edit or delete</button>
    );

  const columns = [
    {
      key: "title",
      header: "Exam",
      render: (e) => (
        <div className="min-w-40">
          <p className="font-medium text-ink">{e.title}</p>
          <p className="text-xs text-muted">
            {e.kind[0].toUpperCase() + e.kind.slice(1)} {e.type?.toUpperCase()} · {e.subject} · {e.level.toUpperCase()} {VERSIONS.find((v) => v.value === e.version)?.short}
            {user.role === "admin" && e.createdByName && ` · by ${e.createdByName}`}
          </p>
          {/* On phones the last column is off the screen */}
          <div className="md:hidden">{actions(e)}</div>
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
      render: (e) => <div className="flex justify-end max-md:hidden">{actions(e)}</div>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Exams</h1>
          <p className="text-sm text-muted">Build an exam from the question bank, then publish it to notify the students of its batches.</p>
        </div>
        <Button onClick={() => router.push(`${basePath}/new`)}>+ New exam</Button>
      </div>

      <div className="flex gap-2">
        {STATUS_TABS.map((t) => (
          <button key={t.value} aria-pressed={status === t.value} onClick={() => setStatus(t.value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${status === t.value ? "bg-purple text-white" : "bg-surface text-muted ring-1 ring-line hover:bg-surface-2"}`}>
            {t.label} <span className={status === t.value ? "text-white/90" : "text-muted"}>{(data ?? []).filter((e) => !t.value || e.status === t.value).length}</span>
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
          <p className="text-sm text-muted">
            <b>{toPublish.title}</b> ({toPublish.questions.length} questions, {toPublish.durationMinutes} minutes) will be shown to{" "}
            {toPublish.batchNames.join(", ")} from {formatExamTime(toPublish.startAt)}. You can change it until the first student starts.
            {toPublish.type === "cq" && " Students write on paper and have 15 more minutes after the end to send photos."}
          </p>
        )}
      </Modal>

      <Modal open={Boolean(toDraft)} onClose={() => setToDraft(null)} title="Make this exam a draft again?"
        footer={<>
          <Button variant="outline" onClick={() => setToDraft(null)}>Cancel</Button>
          <Button loading={busy} onClick={() => run(() => api.post(`/exams/${toDraft.id}/unpublish/`), () => "The exam is a draft again. Now you can edit or delete it.")}>Make it a draft</Button>
        </>}>
        <p className="text-sm text-muted">
          <b>{toDraft?.title}</b> is published. As a draft you can edit or delete it. Its students get a message, and see it again after you publish it.
        </p>
      </Modal>

      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Delete this draft?"
        footer={<>
          <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={() => run(() => api.del(`/exams/${toDelete.id}/`), () => "Exam deleted")}>Delete</Button>
        </>}>
        <p className="text-sm text-muted">{toDelete?.title} will be removed. The questions stay in the bank.</p>
      </Modal>
    </div>
  );
}
