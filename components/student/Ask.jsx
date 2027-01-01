"use client";
import { useRef, useState } from "react";
import { Button, Card, Select, Textarea, useToast } from "@/components/ui";
import DoubtCard from "@/components/doubts/DoubtCard";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import { useAuth } from "@/context/AuthContext";
import { api, fieldErrors } from "@/lib/api";
import { pagePhoto } from "@/lib/photo";
import { subjectAtLevel } from "@/lib/questionConfig";
import { useApi } from "@/lib/useApi";

export default function Ask() {
  const { data, error, reload, setData } = useApi("/doubts/");
  return (
    <div className="mx-auto max-w-3xl space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Ask a teacher</h1>
        <p className="mt-1 text-sm text-muted">Stuck on something? Ask away. Only the teachers of the subject and the admin see your question.</p>
      </div>
      <AskForm onAsked={(doubt) => setData((rows) => [doubt, ...(rows ?? [])])} />
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        <h2 className="text-lg font-semibold">My questions</h2>
        {data?.length === 0 && <Card><EmptyState icon="ask" text="No questions yet. Every good student asks, so send your first one above." /></Card>}
        {data?.map((d) => (
          <DoubtCard key={d.id} doubt={d} onDeleted={d.answeredAt ? undefined : () => setData((rows) => rows.filter((r) => r.id !== d.id))} />
        ))}
      </LoadState>
    </div>
  );
}

function AskForm({ onAsked }) {
  const { user } = useAuth();
  const toast = useToast();
  const subjects = useApi("/subjects/");
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(null); // "photo" | "send"
  const fileInput = useRef(null);

  async function pickPhoto(e) {
    const file = e.target.files[0];
    e.target.value = ""; // so choosing the same file again still counts as a change
    if (!file) return;
    setBusy("photo");
    try {
      setPhoto(await pagePhoto(file));
      setErrors({});
    } catch (err) {
      setErrors({ image: err.message });
    }
    setBusy(null);
  }

  async function send(e) {
    e.preventDefault();
    setFormError("");
    if (!subject) return setErrors({ subject: "Pick a subject." });
    if (!text.trim() && !photo) return setErrors({ text: "Write your question or add a photo of it." });
    setErrors({});
    setBusy("send");
    try {
      onAsked(await api.post("/doubts/", { subject: Number(subject), text, image: photo?.split(",")[1] }));
      setText("");
      setPhoto(null);
      toast("Question sent. We will tell you when a teacher answers.", "success");
    } catch (err) {
      const fields = fieldErrors(err);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(err.message);
    }
    setBusy(null);
  }

  return (
    <Card title="Your question">
      <form onSubmit={send} className="space-y-4" noValidate>
        <Select label="Subject" placeholder="Pick a subject" value={subject} onChange={(e) => setSubject(e.target.value)}
          error={errors.subject ?? subjects.error?.message}
          options={(subjects.data ?? []).filter((s) => subjectAtLevel(s, user.level)).map((s) => ({ value: s.id, label: s.name }))} />
        <Textarea label="Question" rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} error={errors.text}
          hint="Say what you tried and where you got stuck. A photo of the page helps too." />
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URL, nothing for next/image to do */}
        {photo && <img src={photo} alt="The photo you chose" className="max-h-72 max-w-full rounded-2xl border border-line" />}
        {errors.image && <p role="alert" className="text-xs font-medium text-danger">{errors.image}</p>}
        {formError && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{formError}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => fileInput.current.click()} loading={busy === "photo"} disabled={Boolean(busy)}>{photo ? "Change photo" : "Add a photo"}</Button>
          {photo && <Button type="button" variant="ghost" className="text-danger!" onClick={() => setPhoto(null)} disabled={Boolean(busy)}>Remove photo</Button>}
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={pickPhoto} aria-label="Photo of the question" />
          <Button type="submit" className="sm:ml-auto" loading={busy === "send"} disabled={Boolean(busy)}>Send question</Button>
        </div>
      </form>
    </Card>
  );
}
