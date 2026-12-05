import { Badge } from "@/components/ui";
import MathText from "@/components/MathText";
import { CQ_PARTS, VERSIONS, sourceLabel, levelOf } from "@/lib/questionMock";
import { teacherName } from "@/lib/routineMock";
import { getDifficulty } from "@/lib/difficulty";

// Shows one question.
// showAnswer: highlight the correct option and show the explanation
// showMeta:   show the level, source, subject, difficulty and stats line
// children:   optional action buttons (Edit / Delete)
export default function QuestionCard({ question: q, showAnswer = true, showMeta = true, children }) {
  const difficulty = getDifficulty(q.stats);
  const author = teacherName(q.createdBy);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4" lang={q.version}>
      {showMeta && (
        <div className="mb-3 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge color="blue">{levelOf(q.level)?.label} {q.type.toUpperCase()}</Badge>
            <Badge color="gray">{VERSIONS.find((v) => v.value === q.version)?.short}</Badge>
            <Badge color="gray">{sourceLabel(q)}</Badge>
            <Badge color={difficulty.color}>{difficulty.value === "unmeasured" ? difficulty.label : `Difficulty: ${difficulty.label}`}</Badge>
          </div>
          <p className="text-xs text-slate-500">
            {q.subject} · {q.chapter} · by {author === "Unknown teacher" ? "Admin" : author}
            {q.stats?.attempts > 0 &&
              ` · answered by ${q.stats.attempts} students, ${Math.round((q.stats.correct / q.stats.attempts) * 100)}% correct`}
          </p>
        </div>
      )}

      <MathText text={q.text} className="block text-slate-900" />

      {q.type === "mcq" && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {q.options.map((o) => (
            <div
              key={o.id}
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
                showAnswer && o.isCorrect ? "border-green-300 bg-green-50 text-green-800" : "border-slate-200"
              }`}
            >
              <span className="font-semibold">{o.id}.</span>
              <MathText text={o.text} />
            </div>
          ))}
        </div>
      )}

      {/* CQ display is ready for when CQ is switched on */}
      {q.type === "cq" && (
        <ol className="mt-3 space-y-2">
          {q.parts.map((p) => (
            <li key={p.label} className="flex gap-2 text-sm">
              <span className="font-semibold">{p.label}.</span>
              <MathText text={p.text} className="flex-1" />
              <span className="whitespace-nowrap text-xs text-slate-500">
                {CQ_PARTS.find((c) => c.label === p.label)?.name} · {p.marks}
              </span>
            </li>
          ))}
        </ol>
      )}

      {showAnswer && q.type === "mcq" && q.explanation && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          <span className="font-medium">Explanation: </span>
          <MathText text={q.explanation} />
        </p>
      )}

      {children && <div className="mt-3 flex gap-3 border-t border-slate-100 pt-3">{children}</div>}
    </div>
  );
}
