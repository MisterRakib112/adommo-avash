"use client";
import { useEffect, useState } from "react";
import { Card, Chip } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import VideoRow from "@/components/student/VideoRow";
import { useApi } from "@/lib/useApi";
import { WATCH_EVENT } from "@/lib/youtube";

export default function Videos() {
  const { data, error, reload } = useApi("/student/videos/");
  useEffect(() => {
    window.addEventListener(WATCH_EVENT, reload);
    return () => window.removeEventListener(WATCH_EVENT, reload);
  }, [reload]);

  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Videos</h1>
        <p className="mt-1 text-sm text-muted">Lessons for your class. What you watch counts as study time.</p>
      </div>
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        {data?.length === 0 && <Card><EmptyState icon="video" text="Videos for your class will show up here soon." action={{ href: "/student/practice", label: "Go to Practice" }} /></Card>}
        {data?.length > 0 && <Library videos={data} />}
      </LoadState>
    </div>
  );
}

// The rows with the same value under `key`, in the order they first appear: [[value, rows], ...]
const groupBy = (rows, key) => [...new Set(rows.map((r) => r[key]))].map((value) => [value, rows.filter((r) => r[key] === value)]);

function Library({ videos }) {
  const started = videos.filter((v) => v.lastWatchedAt && !v.done).sort((a, b) => Date.parse(b.lastWatchedAt) - Date.parse(a.lastWatchedAt));
  const subjects = groupBy(videos, "subject");
  const [picked, setPicked] = useState(null);
  const [subject, rows] = subjects.find(([name]) => name === picked) ?? subjects.find(([name]) => name === started[0]?.subject) ?? subjects[0];
  return (
    <>
      {started.length > 0 && (
        <Card title="Continue watching">
          <List videos={started.slice(0, 3)} note={(v) => `${v.subject} · ${v.chapter}`} />
        </Card>
      )}
      <Card title="Pick a subject">
        <div role="group" aria-label="Subject" className="flex flex-wrap gap-2">
          {subjects.map(([name]) => <Chip key={name} selected={name === subject} onClick={() => setPicked(name)}>{name}</Chip>)}
        </div>
        {groupBy(rows, "chapter").map(([chapter, list]) => (
          <section key={chapter} className="mt-6">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="min-w-0 font-semibold wrap-break-word">{chapter}</h2>
              <p className="shrink-0 text-sm text-muted">{list.filter((v) => v.done).length} of {list.length} watched</p>
            </div>
            <List videos={list} />
          </section>
        ))}
      </Card>
    </>
  );
}

export function List({ videos, note }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {videos.map((v) => <li key={v.id} className="min-w-0"><VideoRow video={v} note={note?.(v)} /></li>)}
    </ul>
  );
}
