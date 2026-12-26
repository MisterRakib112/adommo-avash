"use client";
import Link from "next/link";
import { Card } from "@/components/ui";
import EmptyState from "@/components/EmptyState";
import LoadState from "@/components/LoadState";
import Icon from "@/components/landing/Icon";
import ChapterPicker, { questions } from "@/components/student/ChapterPicker";
import PracticeSet, { usePractice } from "@/components/student/PracticeSet";
import { useApi } from "@/lib/useApi";

// Pick a subject, then a chapter, and get a set of up to 10 questions.
export default function Practice() {
  const { data, error, reload } = useApi("/student/practice/");
  const practice = usePractice();

  if (practice.set) {
    return <PracticeSet key={practice.set.id} practice={practice} onExit={() => { practice.close(); reload(); }} />;
  }
  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Practice</h1>
        <p className="mt-1 text-sm text-muted">Up to 10 questions at a time, with the answer right after each one.</p>
      </div>
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        {data && (
          <>
            {data.isOpen ? (
              <ChapterPicker subjects={data.subjects} icon="pencil" busy={practice.starting}
                onPick={(subject, chapter) => practice.start(chapter, { subject: subject.id, chapter })} />
            ) : (
              <Card>
                <EmptyState
                  icon="pencil"
                  text={data.level ? `${data.level.toUpperCase()} practice questions are coming soon. Your classes are all in your routine.` : "Join a batch and your practice questions will show up here."}
                  action={{ href: "/student/routine", label: "My routine" }}
                />
              </Card>
            )}
            <ul className="grid gap-3 sm:grid-cols-2">
              <SavedLink href="/student/mistakes" icon="book" color="var(--metric-wrong)" label="Mistake book" count={data.mistakeCount} />
              <SavedLink href="/student/bookmarks" icon="bookmark" color="var(--metric-questions)" label="Bookmarks" count={data.bookmarkCount} />
            </ul>
          </>
        )}
      </LoadState>
    </div>
  );
}

function SavedLink({ href, icon, color, label, count }) {
  return (
    <li>
      <Link href={href} className="press lift flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 [--press-scale:0.985]">
        <span style={{ color }}><Icon name={icon} /></span>
        <span className="flex-1 font-semibold">{label}</span>
        <span className="text-sm text-muted">{questions(count)}</span>
      </Link>
    </li>
  );
}
