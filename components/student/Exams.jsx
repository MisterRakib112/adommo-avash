"use client";
import { useEffect } from "react";
import Link from "next/link";
import { Badge, Card, buttonClass } from "@/components/ui";
import EmptyState from "@/components/EmptyState";
import LoadState from "@/components/LoadState";
import { formatClock, formatExamTime, timeUntil } from "@/lib/time";
import { useApi } from "@/lib/useApi";
import { useNow } from "@/lib/useNow";

const ms = (iso) => new Date(iso).getTime();

// Something on the list starts, ends or gets its result
const changesAt = (e) => ms(e.status === "upcoming" ? e.startAt : e.status === "running" ? e.endAt : e.resultsAt);
const canChange = (e) => e.status !== "finished" || (e.started && !e.hasResult);

export default function Exams() {
  const now = useNow();
  const { data, error, reload } = useApi("/student/exams/");
  const stale = Boolean(data?.exams.some((e) => canChange(e) && now >= changesAt(e)));
  useEffect(() => {
    if (stale) reload();
  }, [stale, now, reload]);

  const by = (status) => data?.exams.filter((e) => e.status === status) ?? [];
  const running = by("running");
  const upcoming = by("upcoming").reverse(); // the next one first
  const finished = by("finished");

  return (
    <div className="mx-auto max-w-3xl space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Exams</h1>
        <p className="mt-1 text-sm text-muted">One try per exam. Marks and correct answers open when it is over.</p>
      </div>
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        {data && (
          <>
            {running.map((e) => <RunningExam key={e.id} exam={e} />)}
            <Card title="Coming up">
              {upcoming.length === 0 ? (
                <EmptyState icon="clipboard" text="No exams scheduled yet. A bit of practice now makes the next one easier." action={{ href: "/student/practice", label: "Go to Practice" }} />
              ) : (
                <ul className="space-y-3">
                  {upcoming.map((e) => <ExamRow key={e.id} exam={e} href={`/student/exams/${e.id}`} badge={<Badge color="yellow" className="shrink-0">{timeUntil(ms(e.startAt), now)}</Badge>} />)}
                </ul>
              )}
            </Card>
            <Card title="Finished">
              {finished.length === 0 ? (
                <EmptyState icon="trophy" text="Exams you finish will be listed here, with your marks." />
              ) : (
                <ul className="space-y-3">{finished.map((e) => <FinishedExam key={e.id} exam={e} />)}</ul>
              )}
            </Card>
          </>
        )}
      </LoadState>
    </div>
  );
}

function RunningExam({ exam: e }) {
  return (
    <Card className="border-(--metric-exams)">
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 text-xl font-bold wrap-break-word">{e.title}</h2>
        <Badge color="yellow" className="shrink-0"><span className="live-dot mr-1" aria-hidden="true" />Live now</Badge>
      </div>
      <p className="mt-1 text-sm text-muted">{e.subject} · {e.questionCount} questions</p>
      <p className="mt-3 font-semibold">{e.submitted ? `Handed in. Your result opens at ${formatClock(e.resultsAt)}.` : `Open until ${formatClock(e.endAt)} for everyone.`}</p>
      {!e.submitted && <Link href={`/student/exams/${e.id}`} className={buttonClass("primary", "lg", "mt-4 w-full sm:w-auto")}>{e.started ? "Go on with the exam" : "Open the exam"}</Link>}
    </Card>
  );
}

function FinishedExam({ exam: e }) {
  if (e.hasResult) return <ExamRow exam={e} href={`/student/results/${e.id}`} badge={<Badge color="green" className="shrink-0">See result</Badge>} />;
  if (e.started) return <ExamRow exam={e} href={`/student/exams/${e.id}`} badge={<Badge color="yellow" className="shrink-0">Result soon</Badge>} />;
  return <ExamRow exam={e} badge={<Badge className="shrink-0">Not taken</Badge>} />;
}

function ExamRow({ exam: e, href, badge }) {
  const Row = href ? Link : "div";
  return (
    <li>
      <Row {...(href && { href })} className={`block rounded-2xl border border-line bg-surface-2 p-4 ${href ? "press lift [--press-scale:0.985]" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 font-semibold wrap-break-word">{e.title}</p>
          {badge}
        </div>
        <p className="mt-1 text-sm text-muted">{e.subject} · {e.questionCount} questions · {e.durationMinutes} min</p>
        <p className="mt-1 text-sm text-muted">{formatExamTime(e.startAt)}</p>
      </Row>
    </li>
  );
}
