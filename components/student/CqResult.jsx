import { Card } from "@/components/ui";
import AnswerPdf from "@/components/exams/AnswerPdf";
import MathText from "@/components/shared/MathText";
import { RingProgress } from "@/components/charts";
import { formatExamTime } from "@/lib/time";

// The result of a CQ exam: a teacher's marks for every part, and the model answers. No rank, see backend/exams/services.py.
export default function CqResult({ result: r }) {
  return (
    <>
      <Card className="text-center">
        <h1 className="text-2xl font-bold wrap-break-word">{r.title}</h1>
        <p className="mt-1 text-sm text-muted">{r.subject} · {formatExamTime(r.startAt)}</p>
        <div className="mt-5 flex justify-center">
          <RingProgress label="Marks" value={r.score} max={r.totalMarks} color="var(--metric-exams)" columns={["Your marks", "Full marks"]} />
        </div>
        <p className="mx-auto mt-4 max-w-sm">Compare your paper with the model answers below, part by part.</p>
        {r.pageCount > 0 && <div className="mt-4 flex justify-center"><AnswerPdf path={`/student/exams/${r.id}/pdf/`} /></div>}
      </Card>
      <section aria-label="Questions and marks" className="space-y-4">
        <h2 className="text-xl font-bold">Questions and marks</h2>
        {r.questions.map((q, i) => (
          <Card key={q.id} title={`Question ${i + 1}`} action={<span className="font-bold">{q.parts.reduce((sum, p) => sum + p.given, 0)} / {q.marks}</span>}>
            <div lang={q.version}>
              <div className="overflow-x-auto overflow-y-hidden py-0.5"><MathText text={q.text} className="block" /></div>
              <ol className="mt-4 space-y-4">
                {q.parts.map((p) => (
                  <li key={p.label} className="text-sm">
                    <div className="flex gap-3">
                      <p className="min-w-0 flex-1 wrap-break-word"><b>{p.label}.</b> <MathText text={p.text} /></p>
                      <p className="shrink-0 font-bold text-(--metric-exams)">{p.given} / {p.marks}</p>
                    </div>
                    <div className="mt-2 overflow-x-auto overflow-y-hidden rounded-lg bg-success/10 px-3 py-2">
                      <span className="font-medium text-success">Model answer: </span>
                      {/* missing while another exam, not over yet, has the same question */}
                      {p.modelAnswer ? <MathText text={p.modelAnswer} /> : "shows here later."}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </Card>
        ))}
      </section>
    </>
  );
}
