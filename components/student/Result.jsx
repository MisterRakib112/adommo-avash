"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import Icon from "@/components/landing/Icon";
import { RingProgress } from "@/components/charts";
import CqResult from "@/components/student/CqResult";
import PracticeQuestion, { Explanation, letterOf } from "@/components/student/PracticeQuestion";
import { formatExamTime } from "@/lib/time";
import { useApi } from "@/lib/useApi";

// URL: /student/results/:id  (the id of the exam)
export default function Result() {
  const { id } = useParams();
  const { data, error, reload } = useApi(`/student/results/${id}/`);
  const missing = error?.status === 404;
  return (
    <div className="mx-auto max-w-3xl space-y-4 md:space-y-6">
      <Link href="/student/results" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline-offset-4 hover:underline">All results</Link>
      {missing && <Card><EmptyState icon="clock" text="There is no result here yet. Results open when the exam is over for everyone." action={{ href: "/student/exams", label: "My exams" }} /></Card>}
      {!missing && (
        <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
          {data?.type === "cq" && <CqResult result={data} />}
          {data && data.type !== "cq" && <Summary result={data} />}
          {data && data.type !== "cq" && (
            <section aria-label="Questions and answers" className="space-y-4">
              <h2 className="text-xl font-bold">Questions and answers</h2>
              {data.questions.map((q, i) => <ReviewQuestion key={q.id} question={q} number={i + 1} />)}
            </section>
          )}
        </LoadState>
      )}
    </div>
  );
}

function Summary({ result: r }) {
  const share = r.score / r.totalMarks;
  let message = "Every exam shows you what to study next. Go through the answers below, then try them again in practice.";
  if (share === 1) message = "Full marks. Brilliant work!";
  else if (share >= 0.7) message = "Great work. You know this well.";
  else if (share >= 0.4) message = "Good effort. A look at the answers below will take you further.";

  const counts = [
    { label: "Correct", value: r.correct, icon: "check", color: "text-(--metric-correct)" },
    { label: "Wrong", value: r.wrong, icon: "cross", color: "text-(--metric-wrong)" },
    { label: "Not answered", value: r.unanswered, icon: "clock", color: "text-muted" },
  ];
  return (
    <Card className="text-center">
      <h1 className="text-2xl font-bold wrap-break-word">{r.title}</h1>
      <p className="mt-1 text-sm text-muted">{r.subject} · {formatExamTime(r.startAt)}</p>
      <div className="mt-5 flex justify-center">
        <RingProgress label="Marks" value={r.score} max={r.totalMarks} color="var(--metric-exams)" columns={["Your marks", "Full marks"]} />
      </div>
      <p className="mt-4 text-lg font-bold">Rank {r.rank} of {r.takers}</p>
      <p className="text-sm text-muted">in {r.batch}</p>
      <p className="mx-auto mt-4 max-w-sm">{message}</p>
      <dl className="mt-5 grid grid-cols-3 gap-2">
        {counts.map((c) => (
          <div key={c.label} className="flex flex-col-reverse justify-end rounded-2xl bg-surface-2 px-1 py-3">
            <dt className="text-xs text-muted">{c.label}</dt>
            <dd className={`flex items-center justify-center gap-1 text-xl font-bold ${c.color}`}><Icon name={c.icon} size={18} />{c.value}</dd>
          </div>
        ))}
      </dl>
      {r.wrong > 0 && (
        <p className="mt-4 text-sm text-muted">
          The wrong ones are in your <Link href="/student/mistakes" className="font-semibold text-accent underline underline-offset-4">Mistake book</Link> for another try.
        </p>
      )}
    </Card>
  );
}

// "answer" is missing while another exam, not over yet, has the same question
function ReviewQuestion({ question: q, number }) {
  const { answer, chosen } = q;
  let status = { text: "The correct answer shows here later.", icon: "clock", color: "text-muted" };
  if (answer?.isCorrect) status = { text: "Correct", icon: "check", color: "text-(--metric-correct)" };
  else if (answer && chosen) status = { text: `Not this time. The answer is ${letterOf(q, answer.correctOption)}.`, icon: "cross", color: "text-(--metric-wrong)" };
  else if (answer) status = { text: `Not answered. The answer is ${letterOf(q, answer.correctOption)}.`, icon: "clock", color: "text-muted" };

  return (
    <Card>
      <h3 className="font-bold">Question {number}</h3>
      <PracticeQuestion question={q} answer={answer && { correctOption: answer.correctOption, chosen }} picked={answer ? undefined : chosen} />
      <p className={`mt-5 flex items-center gap-2 font-bold ${status.color}`}><Icon name={status.icon} size={20} className="shrink-0" />{status.text}</p>
      <Explanation text={answer?.explanation} />
    </Card>
  );
}
