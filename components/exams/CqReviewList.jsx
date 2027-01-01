"use client";
import { useState } from "react";
import Link from "next/link";
import { Badge, Button, Card, Modal, buttonClass, useToast } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { formatExamTime } from "@/lib/time";
import { useApi } from "@/lib/useApi";

// CQ exams with the papers to mark. Used by app/admin/cq-review (all) and app/teacher/cq-review (the server sends their
// own exams and those of their subjects).
export default function CqReviewList({ basePath }) {
  const { user } = useAuth();
  const toast = useToast();
  const { data, error, reload } = useApi("/cq-review/");
  const [toClear, setToClear] = useState(null);
  const [busy, setBusy] = useState(false);

  async function clear() {
    setBusy(true);
    try {
      await api.del(`/cq-review/${toClear.id}/photos/`);
      toast("Photos deleted. The marks are still there.", "success");
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
    setToClear(null);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">CQ review</h1>
        <p className="text-sm text-muted">Read the students&apos; papers and give marks for every part. Students see their marks when the exam is over for everyone.</p>
      </div>
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        {data?.length === 0 && <Card><EmptyState icon="pencil" text="No CQ exam has started yet. Make one under Exams and choose CQ." /></Card>}
        {data?.map((e) => (
          <Card key={e.id}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="min-w-0 font-semibold wrap-break-word">{e.title}</h2>
              <StatusBadge exam={e} />
            </div>
            <p className="mt-1 text-sm text-muted">{e.subject} · {e.batches.join(", ")} · {formatExamTime(e.startAt)}</p>
            <p className="mt-1 text-sm text-muted">{e.marked} marked · {e.waiting} waiting · {e.photos} {e.photos === 1 ? "photo" : "photos"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`${basePath}/${e.id}`} className={buttonClass(e.waiting ? "primary" : "outline")}>{e.waiting ? "Give marks" : "Open"}</Link>
              {user.role === "admin" && e.open && e.waiting === 0 && e.photos > 0 && (
                <Button variant="ghost" className="text-danger!" onClick={() => setToClear(e)}>Delete photos</Button>
              )}
            </div>
          </Card>
        ))}
      </LoadState>
      <Modal open={Boolean(toClear)} onClose={() => setToClear(null)} title="Delete the photos of this exam?"
        footer={<>
          <Button variant="outline" onClick={() => setToClear(null)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={clear}>Delete photos</Button>
        </>}>
        <p className="text-sm text-muted">
          The {toClear?.photos} photos of <b>{toClear?.title}</b> are removed to free space. Nobody can open the papers again. The marks stay. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}

function StatusBadge({ exam: e }) {
  if (e.waiting) return <Badge color="yellow" className="shrink-0">{e.waiting} to mark</Badge>;
  if (!e.open) return <Badge className="shrink-0">Students are writing</Badge>;
  return <Badge color="green" className="shrink-0">{e.marked ? "All marked" : "No papers"}</Badge>;
}
