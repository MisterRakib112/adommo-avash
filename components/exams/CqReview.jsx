"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Button, Card, Chip, Input, useToast } from "@/components/ui";
import { AiCard, AiPart } from "@/components/exams/AiMarks";
import AnswerPdf from "@/components/exams/AnswerPdf";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import MathText from "@/components/shared/MathText";
import { api } from "@/lib/api";
import { formatExamTime } from "@/lib/time";
import { useApi } from "@/lib/useApi";
import { useAiMarks } from "@/lib/useAiMarks";

const keyOf = (question, part) => `${question}-${part}`;
const savedMarks = (paper) => Object.fromEntries(paper.marks.map((m) => [keyOf(m.question, m.part), String(m.marks)]));

// Give marks for one CQ exam: the paper on the left, the questions with their model answers on the right.
export default function CqReview({ basePath }) {
  const { id } = useParams();
  const { data: exam, error, reload, setData } = useApi(`/cq-review/${id}/`);
  const [picked, setPicked] = useState(null); // the id of a paper
  const [drafts, setDrafts] = useState({}); // { paper id: marks typed but not saved }, so looking at another paper loses nothing

  const ai = useAiMarks((id, state) => setData((d) => ({ ...d, papers: d.papers.map((p) => (p.id === id ? { ...p, ai: state } : p)) })));

  const paper = exam?.papers.find((p) => p.id === picked) ?? exam?.papers.find((p) => !p.markedAt && p.pageCount) ?? exam?.papers[0];

  function onSaved(data) {
    setDrafts((d) => ({ ...d, [paper.id]: undefined }));
    setData(data);
    const next = data.papers.find((p) => !p.markedAt && p.pageCount);
    setPicked(next?.id ?? paper.id);
    window.scrollTo(0, 0);
  }

  return (
    <div className="space-y-4">
      <Link href={basePath} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline-offset-4 hover:underline">All CQ exams</Link>
      <LoadState loading={!exam} error={exam ? null : error} onRetry={reload}>
        {exam && (
          <>
            <div>
              <h1 className="text-2xl font-bold wrap-break-word">{exam.title}</h1>
              <p className="text-sm text-muted">{exam.subject} · {exam.batches.join(", ")} · {exam.marked} marked, {exam.waiting} waiting</p>
              {!exam.open && (
                <p className="text-sm text-muted">
                  Students can send photos until {formatExamTime(exam.opensAt)}. You can mark a paper as soon as it is handed in; students see their marks after that time.
                </p>
              )}
            </div>
            {!paper ? (
              <Card><EmptyState icon={exam.open ? "clipboard" : "clock"} text={exam.open ? "No student took this exam." : "No student has handed in a paper yet."} /></Card>
            ) : (
              <>
                <div role="group" aria-label="Papers" className="flex flex-wrap gap-2">
                  {exam.papers.map((p) => (
                    <Chip key={p.id} selected={p.id === paper.id} onClick={() => setPicked(p.id)}>
                      {p.student}
                      {p.markedAt ? <Badge color="green">{p.score}</Badge> : <Badge color={p.pageCount ? "yellow" : "gray"}>{p.pageCount ? "To mark" : "No photos"}</Badge>}
                    </Chip>
                  ))}
                </div>
                <div className="grid items-start gap-4 lg:grid-cols-2">
                  <Card title={paper.student} action={<span className="text-sm text-muted">{paper.batch}</span>} className="min-w-0 lg:sticky lg:top-20">
                    {paper.pageCount > 0 ? (
                      <>
                        <p className="mb-3 text-sm text-muted">{paper.pageCount} {paper.pageCount === 1 ? "page" : "pages"}</p>
                        <AnswerPdf key={paper.id} path={`/cq-review/papers/${paper.id}/pdf/`} frame />
                      </>
                    ) : (
                      <p className="text-sm text-muted">
                        {paper.markedAt ? "The photos were deleted or never sent." : "This student started the exam but sent no photos. If you have the paper itself, you can still give marks."}
                      </p>
                    )}
                  </Card>
                  <MarksForm
                    key={`form-${paper.id}`} exam={exam} paper={paper} ai={ai} onSaved={onSaved}
                    marks={drafts[paper.id] ?? savedMarks(paper)}
                    setMarks={(marks) => setDrafts((d) => ({ ...d, [paper.id]: { ...(d[paper.id] ?? savedMarks(paper)), ...marks } }))}
                  />
                </div>
              </>
            )}
          </>
        )}
      </LoadState>
    </div>
  );
}

function MarksForm({ exam, paper, ai, marks, setMarks, onSaved }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [checked, setChecked] = useState(false); // show what is missing only after the first try
  const [error, setError] = useState("");

  const parts = exam.questions.flatMap((q) => q.parts.map((p) => ({ question: q.id, part: p.label, full: p.marks, value: marks[keyOf(q.id, p.label)] ?? "" })));
  const isFine = (value, full) => /^\d+$/.test(value) && Number(value) <= full;
  const total = parts.reduce((sum, p) => sum + (isFine(p.value, p.full) ? Number(p.value) : 0), 0);
  const full = parts.reduce((sum, p) => sum + p.full, 0);
  const suggested = Object.fromEntries(paper.ai.marks.map((m) => [keyOf(m.question, m.part), m]));

  async function save(e) {
    e.preventDefault();
    setChecked(true);
    setError("");
    if (!parts.every((p) => isFine(p.value, p.full))) return setError("Give marks for every part. Write 0 where there is no answer.");
    setSaving(true);
    try {
      const data = await api.put(`/cq-review/papers/${paper.id}/marks/`, { marks: parts.map((p) => ({ question: p.question, part: p.part, marks: Number(p.value) })) });
      toast(`${paper.student}: ${total} of ${full} saved`, "success");
      setSaving(false);
      onSaved(data);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} noValidate className="min-w-0 space-y-4">
      {(paper.ai.marks.length > 0 || (exam.aiReady && paper.pageCount > 0)) && (
        <AiCard paper={paper} full={full} ai={ai} onUse={() => setMarks(savedMarks({ marks: paper.ai.marks }))} />
      )}
      {exam.questions.map((q, i) => (
        <Card key={q.id} title={`Question ${i + 1}`}>
          <div lang={q.version} className="overflow-x-auto overflow-y-hidden py-0.5 text-sm"><MathText text={q.text} className="block" /></div>
          <ol className="mt-4 space-y-5">
            {q.parts.map((p) => {
              const key = keyOf(q.id, p.label);
              const value = marks[key] ?? "";
              return (
                <li key={p.label} className="space-y-2 text-sm">
                  <div className="flex items-start gap-3">
                    <p lang={q.version} className="min-w-0 flex-1 wrap-break-word"><b>{p.label}.</b> <MathText text={p.text} /></p>
                    <div className="w-24 shrink-0">
                      <Input label={`Out of ${p.marks}`} aria-label={`Question ${i + 1}, part ${p.label}, out of ${p.marks}`} inputMode="numeric" autoComplete="off" value={value}
                        onChange={(e) => setMarks({ [key]: e.target.value.trim() })} error={(checked || value !== "") && !isFine(value, p.marks) ? `0 to ${p.marks}` : undefined} />
                    </div>
                  </div>
                  {suggested[key] && <AiPart suggestion={suggested[key]} full={p.marks} lang={q.version} />}
                  <details className="rounded-lg bg-success/10 px-3 py-2">
                    <summary className="min-h-6 cursor-pointer font-medium text-success">Model answer</summary>
                    <div lang={q.version} className="mt-1 overflow-x-auto overflow-y-hidden py-0.5"><MathText text={p.modelAnswer} /></div>
                  </details>
                </li>
              );
            })}
          </ol>
        </Card>
      ))}
      <Card>
        <p className="text-lg font-bold">Total: {total} of {full}</p>
        {paper.markedAt && <p className="text-sm text-muted">Marked by {paper.markedBy || "a teacher"}. You can still correct the marks.</p>}
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
        <Button type="submit" className="mt-3 w-full sm:w-auto" loading={saving}>{paper.markedAt ? "Save changes" : "Save marks"}</Button>
      </Card>
    </form>
  );
}
