"use client";
import { Button, Card, Spinner } from "@/components/ui";
import MathText from "@/components/shared/MathText";

// The AI's help for one paper: ask for suggestions, see how far it is, and put the suggested marks into the form.
export function AiCard({ paper, full, ai, onUse }) {
  const { pages, pagesDone, matched, questions, questionsDone, marks, lost } = paper.ai;
  const running = ai.running === paper.id;
  const done = questionsDone === questions;
  const finished = done && !running;
  const started = pagesDone > 0;
  const step = done ? "Starting again..."
    : pagesDone < pages ? `Reading photo ${pagesDone + 1} of ${pages}...`
    : !matched ? "Finding which question each answer belongs to..."
    : `Checking question ${questionsDone + 1} of ${questions}...`;
  return (
    <Card title="AI suggestion">
      {finished ? (
        <>
          <p className="text-lg font-bold">{marks.reduce((sum, m) => sum + m.marks, 0)} of {full}</p>
          <p className="mt-1 text-sm text-muted">The AI can misread handwriting. Compare it with the photos, then change what is wrong. Nothing counts until you save.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={onUse}>Fill in these marks</Button>
            <Button type="button" variant="outline" disabled={ai.running !== null} onClick={() => ai.ask(paper.id, true)}>Ask the AI again</Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">
            The AI reads the photos and suggests marks for every part. You decide what counts. The photos go to Groq, an AI company in the USA, without the student&apos;s name. Do not use it if there is a name on the paper.
          </p>
          <div role="status">
            {running && <p className="mt-3 flex items-center gap-2 text-sm font-semibold"><Spinner size={18} />{step}</p>}
            {running && ai.waiting && <p className="mt-1 text-sm text-muted">The free AI plan has a limit per minute. It goes on by itself soon. Keep this page open.</p>}
          </div>
          {!running && <Button type="button" variant="outline" className="mt-3" disabled={ai.running !== null} onClick={() => ai.ask(paper.id)}>{started ? "Go on with the AI" : "Ask the AI"}</Button>}
        </>
      )}
      {ai.error?.id === paper.id && <p role="alert" className="mt-2 text-sm text-danger">{ai.error.message}</p>}
      {lost.length > 0 && (
        <details className="mt-3 rounded-lg bg-warning/10 px-3 py-2 text-sm">
          <summary className="min-h-6 cursor-pointer font-medium text-warning">The AI does not know which question this belongs to</summary>
          {lost.map((text, i) => <Scroll key={i}><MathText text={text} /></Scroll>)}
        </details>
      )}
    </Card>
  );
}

// The suggestion for one part, under its question
export function AiPart({ suggestion: s, full, lang }) {
  return (
    <div className="rounded-lg bg-accent/10 px-3 py-2">
      <p className="font-medium text-accent">AI: {s.marks} of {full}</p>
      <Scroll lang={lang}><MathText text={s.comment} /></Scroll>
      {s.read && (
        <details className="mt-1">
          <summary className="min-h-6 cursor-pointer text-muted">What the AI read</summary>
          <Scroll lang={lang}><MathText text={s.read} /></Scroll>
        </details>
      )}
    </div>
  );
}

function Scroll({ children, lang }) {
  return <div lang={lang} className="mt-1 overflow-x-auto overflow-y-hidden py-0.5 wrap-break-word">{children}</div>;
}
