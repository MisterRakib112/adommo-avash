"use client";
import { useState } from "react";
import { Badge, Card, Chip } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import Icon from "@/components/landing/Icon";
import { useApi } from "@/lib/useApi";

const PERIODS = [
  { key: "daily", label: "Today", empty: "No marks for today yet. The list fills when an exam is over." },
  { key: "weekly", label: "This week", empty: "No marks this week yet. The week starts on Saturday." },
  { key: "monthly", label: "This month", empty: "No marks this month yet. The next exam opens the list." },
];

export default function Leaderboard() {
  const [period, setPeriod] = useState(PERIODS[1]);
  const { data, error, reload } = useApi(`/student/leaderboard/?period=${period.key}`);
  const loading = data && data.period !== period.key; // the old list stays, dimmed, until the new one is here
  return (
    <div className="mx-auto max-w-3xl space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Leaderboard</h1>
        <p className="mt-1 text-sm text-muted">Marks of all finished exams, added up. Students of your level and version.</p>
      </div>
      <div role="group" aria-label="Period" className="flex flex-wrap gap-2">
        {PERIODS.map((p) => <Chip key={p.key} selected={p === period} onClick={() => setPeriod(p)}>{p.label}</Chip>)}
      </div>
      <LoadState loading={!data} error={loading || !data ? error : null} onRetry={reload}>
        {data && (
          <Card className={loading ? "opacity-50" : ""}>
            {data.rows.length === 0 ? (
              <EmptyState icon="trophy" text={period.empty} action={{ href: "/student/exams", label: "See exams" }} />
            ) : (
              <>
                <ol className="space-y-2">{data.rows.map((r, i) => <Row key={i} row={r} />)}</ol>
                {data.me && !data.rows.some((r) => r.isMe) && (
                  <div className="mt-4 border-t border-line pt-4">
                    <p className="mb-2 text-sm text-muted">Your place</p>
                    <Row row={data.me} as="div" />
                  </div>
                )}
                {!data.me && <p className="mt-4 text-center text-sm text-muted">Your name comes here with your next exam marks. Good luck!</p>}
              </>
            )}
          </Card>
        )}
      </LoadState>
    </div>
  );
}

function Row({ row: r, as: Tag = "li" }) {
  return (
    <Tag className={`flex items-center gap-3 rounded-2xl border p-3 ${r.isMe ? "border-accent bg-accent/10" : "border-line bg-surface-2"}`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-full font-bold tabular-nums ${r.rank <= 3 ? "bg-(--metric-exams) text-canvas" : "border border-line-strong"}`}>
        <span className="sr-only">Rank </span>{r.rank}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 font-semibold wrap-break-word">
          {r.name}
          {r.rank === 1 && <Icon name="trophy" size={18} className="text-(--metric-exams)" />}
          {r.isMe && <Badge color="violet">You</Badge>}
        </span>
        <span className="block text-sm text-muted">{r.batch}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-lg font-bold tabular-nums text-(--metric-exams)">{r.marks}<span className="text-sm font-semibold"> {r.marks === 1 ? "mark" : "marks"}</span></span>
        <span className="block text-xs text-muted">{r.exams} {r.exams === 1 ? "exam" : "exams"}</span>
      </span>
    </Tag>
  );
}
