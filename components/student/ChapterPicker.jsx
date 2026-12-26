"use client";
import { useState } from "react";
import { Card, Chip, Spinner } from "@/components/ui";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/landing/Icon";

export const questions = (n) => `${n} ${n === 1 ? "question" : "questions"}`;

// Pick a subject, then a chapter. Used by Practice (MCQ) and CQ.
// subjects: [{ id, name, chapters: [{ name, questionCount }] }]
// busy:     the name of the chapter that is loading, if any
export default function ChapterPicker({ subjects, icon, busy, onPick }) {
  const [picked, setPicked] = useState(null);
  const subject = subjects.find((s) => s.id === picked) ?? subjects.find((s) => s.chapters.length) ?? subjects[0];
  if (!subject) return <Card><EmptyState icon={icon} text="Questions will show up here soon." /></Card>;

  return (
    <Card title="Pick a subject">
      <div role="group" aria-label="Subject" className="flex flex-wrap gap-2">
        {subjects.map((s) => <Chip key={s.id} selected={s === subject} onClick={() => setPicked(s.id)}>{s.name}</Chip>)}
      </div>
      <h2 className="mb-4 mt-6 font-semibold">Pick a chapter</h2>
      {subject.chapters.length === 0 ? (
        <EmptyState icon={icon} text={`No ${subject.name} questions here yet. Try another subject for now.`} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subject.chapters.map((c) => (
            <li key={c.name} className="min-w-0">
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => onPick(subject, c.name)}
                className="press lift flex h-full min-h-16 w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2 px-4 py-3 text-left [--press-scale:0.985]"
              >
                <span className="min-w-0">
                  <span className="block font-semibold wrap-break-word">{c.name}</span>
                  <span className="mt-0.5 block text-sm text-muted">{questions(c.questionCount)}</span>
                </span>
                <span className="shrink-0 text-(--metric-questions)">
                  {busy === c.name ? <Spinner size={20} /> : <Icon name={icon} size={20} />}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
