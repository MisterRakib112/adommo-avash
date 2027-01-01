import { Badge } from "@/components/ui";
import MathText from "@/components/shared/MathText";
import { CQ_PART_NAMES, VERSIONS, sourceLabel, levelOf } from "@/lib/questionConfig";
import { getDifficulty } from "@/lib/difficulty";

// Shows one question.
// showAnswer: highlight the correct option and show the explanation, or show the model answers of a CQ
// showMeta:   show the level, source, subject, difficulty and stats line
// children:   optional action buttons (Edit / Delete)
export default function QuestionCard({ question: q, showAnswer = true, showMeta = true, children }) {
  const difficulty = getDifficulty(q);

  return (
    <div className="rounded-xl border border-line bg-surface p-4" lang={q.version}>
      {showMeta && (
        <div className="mb-3 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge color="blue">{levelOf(q.level)?.label} {q.type.toUpperCase()}</Badge>
            <Badge color="gray">{VERSIONS.find((v) => v.value === q.version)?.short}</Badge>
            <Badge color="gray">{sourceLabel(q)}</Badge>
            {q.type === "mcq" && (
              <Badge color={difficulty.color}>{difficulty.value === "unmeasured" ? difficulty.label : `Difficulty: ${difficulty.label}`}</Badge>
            )}
          </div>
          <p className="text-xs text-muted">
            {q.subject} · {q.chapter} · by {q.createdByName || "Admin"}
            {q.attempts > 0 &&
              ` · ${q.attempts} ${q.attempts === 1 ? "answer" : "answers"}, ${Math.round((q.correct / q.attempts) * 100)}% correct`}
          </p>
        </div>
      )}

      <MathText text={q.text} className="block text-ink" />

      {q.type === "mcq" && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {q.options.map((o) => (
            <div
              key={o.id}
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
                showAnswer && o.isCorrect ? "border-success/40 bg-success/10 text-success" : "border-line"
              }`}
            >
              <span className="font-semibold">{o.id}.</span>
              <MathText text={o.text} />
            </div>
          ))}
        </div>
      )}

      {q.type === "cq" && (
        <ol className="mt-3 space-y-2">
          {q.parts.map((p) => (
            <li key={p.label} className="text-sm">
              <div className="flex gap-2">
                <span className="font-semibold">{p.label}.</span>
                <MathText text={p.text} className="min-w-0 flex-1" />
                <span className="whitespace-nowrap text-xs text-muted">
                  {q.parts.length === 4 && `${CQ_PART_NAMES[p.label]} · `}{p.marks} {p.marks === 1 ? "mark" : "marks"}
                </span>
              </div>
              {showAnswer && p.modelAnswer && (
                // Scrolls sideways: a truth table can be wider than a phone
                <p className="mt-1 overflow-x-auto rounded-lg bg-success/10 px-3 py-2">
                  <span className="font-medium text-success">Model answer: </span>
                  <MathText text={p.modelAnswer} />
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      {showAnswer && q.type === "mcq" && q.explanation && (
        <p className="mt-3 rounded-lg bg-surface-2 px-3 py-2 text-sm text-muted">
          <span className="font-medium">Explanation: </span>
          <MathText text={q.explanation} />
        </p>
      )}

      {children && <div className="mt-3 flex gap-3 border-t border-line pt-3">{children}</div>}
    </div>
  );
}
