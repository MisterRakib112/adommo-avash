import { Badge } from "@/components/ui";
import MathText from "@/components/MathText";
import { CQ_PARTS, DIFFICULTIES } from "@/lib/questionMock";
import { teacherName } from "@/lib/routineMock";
import { questionMarks } from "@/lib/questionStore";

const DIFF_COLOR = { easy: "green", medium: "yellow", hard: "red" };

// Shows one MCQ or CQ. showAnswer highlights the correct MCQ option and the explanation.
// children = optional action buttons (Edit / Delete)
export default function QuestionCard({ question: q, showAnswer = true, showMeta = true, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      {showMeta && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge color="blue">{q.type.toUpperCase()}</Badge>
          <Badge color={DIFF_COLOR[q.difficulty]}>{DIFFICULTIES.find((d) => d.value === q.difficulty)?.label}</Badge>
          <span className="text-xs text-slate-500">
            {q.subject} · {q.chapter} · {questionMarks(q)} {questionMarks(q) === 1 ? "mark" : "marks"}
            {q.createdBy && ` · by ${teacherName(q.createdBy) === "Unknown teacher" ? "Admin" : teacherName(q.createdBy)}`}
          </span>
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
