"use client";
import { useState } from "react";
import { Badge, Button, Card, Modal, useToast } from "@/components/ui";
import MathText from "@/components/shared/MathText";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/time";

// One question to a teacher, with its photo and answer. Used by the student, the teachers and the admin.
// Pass `onDeleted` to show Delete. `children` go below the answer.
export default function DoubtCard({ doubt, showStudent = false, onDeleted, children }) {
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    setDeleting(true);
    try {
      await api.del(`/doubts/${doubt.id}/`);
      toast("Question deleted", "info");
      onDeleted();
    } catch (err) {
      toast(err.message, "error"); // e.g. a teacher has just answered it
    }
    setDeleting(false);
    setAsking(false);
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge color="violet">{doubt.subjectName}</Badge>
        {!showStudent && <Badge color={doubt.answeredAt ? "green" : "yellow"}>{doubt.answeredAt ? "Answered" : "Waiting for a teacher"}</Badge>}
        {showStudent && <p className="min-w-0 text-sm font-semibold wrap-break-word">{doubt.studentName}{doubt.batchName && <span className="font-normal text-muted"> · {doubt.batchName}</span>}</p>}
        <p className="ml-auto text-xs text-muted">{formatDateTime(doubt.createdAt)}</p>
      </div>
      {doubt.text && <p className="text-sm leading-relaxed wrap-break-word"><MathText text={doubt.text} /></p>}
      {doubt.hasPhoto && <DoubtPhoto id={doubt.id} />}
      {doubt.answeredAt && (
        <div className="rounded-2xl border border-line bg-surface-2 p-4">
          <p className="mb-1 text-xs font-semibold text-success">{doubt.answeredByName ? `Answer from ${doubt.answeredByName}` : "Answer"}</p>
          <p className="text-sm leading-relaxed wrap-break-word"><MathText text={doubt.answer} /></p>
        </div>
      )}
      {children}
      {onDeleted && <div><Button variant="ghost" className="-ml-4 text-danger!" onClick={() => setAsking(true)}>Delete question</Button></div>}
      <Modal open={asking} onClose={() => setAsking(false)} title="Delete this question?"
        footer={<>
          <Button variant="outline" onClick={() => setAsking(false)}>Cancel</Button>
          <Button variant="danger" onClick={remove} loading={deleting}>Delete</Button>
        </>}>
        <p className="text-sm text-muted">The question, its photo and its answer are removed. This cannot be undone.</p>
      </Modal>
    </Card>
  );
}

// Loaded only when someone wants to see it: a list of photos would use a lot of mobile data
function DoubtPhoto({ id }) {
  const toast = useToast();
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setImage((await api.get(`/doubts/${id}/photo/`)).image);
    } catch (err) {
      toast(err.message, "error");
    }
    setLoading(false);
  }

  if (!image) return <div><Button variant="outline" onClick={load} loading={loading}>Show photo</Button></div>;
  // eslint-disable-next-line @next/next/no-img-element -- a data URL, nothing for next/image to do
  return <img src={image} alt="Photo of the question" className="max-w-full rounded-2xl border border-line" />;
}
