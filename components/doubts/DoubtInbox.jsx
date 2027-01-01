"use client";
import { useRef, useState } from "react";
import { Button, Card, Chip, Textarea, useToast } from "@/components/ui";
import DoubtCard from "@/components/doubts/DoubtCard";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import MathText from "@/components/shared/MathText";
import SymbolToolbar from "@/components/math/SymbolToolbar";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { insertAtCursor } from "@/lib/insertAtCursor";
import { useApi } from "@/lib/useApi";

// Questions from students. Used by app/teacher/doubts (the teacher's subjects) and app/admin/doubts (all).
export default function DoubtInbox() {
  const [status, setStatus] = useState("waiting");
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Student questions</h1>
        <p className="text-sm text-muted">Students see your answer right away and get a notification. Teachers see the questions for their own subjects.</p>
      </div>
      <div role="group" aria-label="Show" className="flex gap-2">
        <Chip selected={status === "waiting"} onClick={() => setStatus("waiting")}>Waiting</Chip>
        <Chip selected={status === "answered"} onClick={() => setStatus("answered")}>Answered</Chip>
      </div>
      <List key={status} status={status} />
    </div>
  );
}

function List({ status }) {
  const { user } = useAuth();
  const { data, error, reload, setData } = useApi(`/doubts/?status=${status}`);
  const isAdmin = user.role === "admin";
  const drop = (id) => setData((rows) => rows.filter((r) => r.id !== id));
  const saved = (doubt) => (status === "waiting" ? drop(doubt.id) : setData((rows) => rows.map((r) => (r.id === doubt.id ? doubt : r))));
  return (
    <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
      {data?.length === 0 && <Card><EmptyState icon="ask" text={status === "waiting" ? "No questions are waiting. All done!" : "No answered questions yet."} /></Card>}
      {data?.map((d) => (
        <DoubtCard key={d.id} doubt={d} showStudent onDeleted={isAdmin ? () => drop(d.id) : undefined}>
          {(!d.answeredAt || isAdmin || d.answeredBy === user.id) && <AnswerForm doubt={d} onSaved={saved} />}
        </DoubtCard>
      ))}
    </LoadState>
  );
}

function AnswerForm({ doubt, onSaved }) {
  const toast = useToast();
  const [answer, setAnswer] = useState(null); // null = closed
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const field = useRef(null);

  function insert(symbol) {
    const { value, placeCursor } = insertAtCursor(field.current, symbol);
    setAnswer(value);
    requestAnimationFrame(placeCursor); // after React has updated the field
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const saved = await api.put(`/doubts/${doubt.id}/answer/`, { answer });
      toast(doubt.answeredAt ? "Answer updated" : "Answer sent", "success");
      setAnswer(null);
      onSaved(saved);
    } catch (err) {
      setError(err.message); // the text stays, so nothing typed is lost
    }
    setSaving(false);
  }

  if (answer === null) {
    return <div><Button variant={doubt.answeredAt ? "outline" : "primary"} onClick={() => setAnswer(doubt.answer)}>{doubt.answeredAt ? "Change answer" : "Answer"}</Button></div>;
  }
  return (
    <div className="space-y-3">
      <SymbolToolbar onInsert={insert} />
      <Textarea ref={field} label="Your answer" rows={5} maxLength={4000} autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} error={error}
        hint={"Math can be typed between $ signs, for example $\\frac{1}{2}$."} />
      {answer.includes("$") && (
        <div className="rounded-xl border border-line p-3">
          <p className="mb-1 text-xs font-semibold text-muted">How the student sees it</p>
          <p className="text-sm wrap-break-word"><MathText text={answer} /></p>
        </div>
      )}
      <div className="flex gap-2">
        <Button onClick={save} loading={saving} disabled={!answer.trim()}>{doubt.answeredAt ? "Save answer" : "Send answer"}</Button>
        <Button variant="outline" onClick={() => setAnswer(null)} disabled={saving}>Cancel</Button>
      </div>
    </div>
  );
}
