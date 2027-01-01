"use client";
import Link from "next/link";
import { Card } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import { formatExamTime } from "@/lib/time";
import { useApi } from "@/lib/useApi";

export default function Results() {
  const { data, error, reload } = useApi("/student/results/");
  return (
    <div className="mx-auto max-w-3xl space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Results</h1>
        <p className="mt-1 text-sm text-muted">Only you can see this page.</p>
      </div>
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        {data?.length === 0 && (
          <Card><EmptyState icon="chart" text="Your marks will be here after your first online exam." action={{ href: "/student/exams", label: "See exams" }} /></Card>
        )}
        {data?.length > 0 && (
          <ul className="space-y-3">
            {data.map((r) => (
              <li key={r.id}>
                <Link href={`/student/results/${r.id}`} className="press lift flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 [--press-scale:0.985]">
                  <div className="min-w-0">
                    <p className="font-semibold wrap-break-word">{r.title}</p>
                    <p className="mt-1 text-sm text-muted">{r.subject} · {formatExamTime(r.startAt)}</p>
                    <p className="mt-1 text-sm text-muted">{r.rank ? `Rank ${r.rank} of ${r.takers} in your batch` : "CQ exam"}</p>
                  </div>
                  <p className="shrink-0 text-right">
                    <span className="block text-2xl font-bold tabular-nums text-(--metric-exams)">{r.score}<span className="text-base font-semibold text-muted"> / {r.totalMarks}</span></span>
                    <span className="text-xs text-muted">marks</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </LoadState>
    </div>
  );
}
