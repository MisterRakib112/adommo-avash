"use client";
import { useId, useState } from "react";
import { Button, Card } from "@/components/ui";
import EmptyState from "@/components/EmptyState";
import LoadState from "@/components/LoadState";
import MathText from "@/components/MathText";
import LongList from "@/components/questions/LongList";
import ChapterPicker from "@/components/student/ChapterPicker";
import { withQuery } from "@/lib/api";
import { partLetter, sourceLabel } from "@/lib/questionConfig";
import { useApi } from "@/lib/useApi";

// Wide formulas scroll inside their own line, so the page never scrolls sideways
const scrolls = "min-w-0 overflow-x-auto overflow-y-hidden py-0.5 wrap-break-word";

// Creative questions (CQ) to read and try on paper. The model answer of each part opens with a tap.
export default function CreativeQuestions() {
  const [picked, setPicked] = useState(null); // { subject, chapter }
  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      {picked ? <Chapter {...picked} onBack={() => setPicked(null)} /> : <Menu onPick={(subject, chapter) => setPicked({ subject, chapter })} />}
    </div>
  );
}

function Menu({ onPick }) {
  const { data, error, reload } = useApi("/student/cq/");
  return (
    <>
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Creative questions</h1>
        <p className="mt-1 text-sm text-muted">Write the answer on paper first, then compare it with the model answer.</p>
      </div>
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        {data && (data.isOpen ? <ChapterPicker subjects={data.subjects} icon="board" onPick={onPick} /> : (
          <Card>
            <EmptyState icon="board" text="Join a batch and your creative questions will show up here." action={{ href: "/student/routine", label: "My routine" }} />
          </Card>
        ))}
      </LoadState>
    </>
  );
}

function Chapter({ subject, chapter, onBack }) {
  const { data, error, reload } = useApi(withQuery("/student/cq/questions/", { subject: subject.id, chapter }));
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold wrap-break-word md:text-3xl">{chapter}</h1>
          <p className="mt-1 text-sm text-muted">{subject.name} · Creative questions</p>
        </div>
        <Button variant="outline" onClick={onBack}>All chapters</Button>
      </div>
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        {data && (
          <>
            {data.count > data.questions.length && <p className="text-sm text-muted">Showing the newest {data.questions.length} of {data.count}.</p>}
            <LongList items={data.questions}>{(q) => <Question key={q.id} question={q} />}</LongList>
          </>
        )}
      </LoadState>
    </>
  );
}

function Question({ question: q }) {
  return (
    <Card>
      <p className="text-sm text-muted">{sourceLabel(q)}</p>
      <div lang={q.version}>
        <MathText text={q.text} className={`mt-2 block text-lg leading-relaxed ${scrolls}`} />
        <ol className="mt-4 divide-y divide-line border-t border-line">
          {q.parts.map((p) => <Part key={p.label} part={p} letter={partLetter(q.version, p.label)} />)}
        </ol>
      </div>
    </Card>
  );
}

function Part({ part, letter }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <li className="py-3">
      <div className="flex gap-3">
        <span className="py-0.5 font-semibold">{letter}.</span>
        <MathText text={part.text} className={`flex-1 leading-relaxed ${scrolls}`} />
        <span className="py-0.5 font-semibold text-muted" aria-label={`${part.marks} ${part.marks === 1 ? "mark" : "marks"}`}>{part.marks}</span>
      </div>
      {part.answer && (
        <div className="mt-1 pl-7">
          <button type="button" lang="en" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}
            className="press min-h-11 text-sm font-semibold text-accent">
            {open ? "Hide answer" : "Show answer"}
          </button>
          <div id={id} hidden={!open}>
            <MathText text={part.answer} className={`block rounded-xl bg-surface-2 px-4 py-3 leading-relaxed ${scrolls}`} />
          </div>
        </div>
      )}
    </li>
  );
}
