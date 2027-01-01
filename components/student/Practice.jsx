"use client";
import { useState } from "react";
import Link from "next/link";
import { Card, Chip, Spinner } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import Icon from "@/components/landing/Icon";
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
            {data.isOpen ? <Chapters subjects={data.subjects} practice={practice} /> : (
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

const questions = (n) => `${n} ${n === 1 ? "question" : "questions"}`;

function Chapters({ subjects, practice }) {
  const [picked, setPicked] = useState(null);
  const subject = subjects.find((s) => s.id === picked) ?? subjects.find((s) => s.chapters.length) ?? subjects[0];
  if (!subject) return <Card><EmptyState icon="pencil" text="Practice questions will show up here soon." /></Card>;

  return (
    <Card title="Pick a subject">
      <div role="group" aria-label="Subject" className="flex flex-wrap gap-2">
        {subjects.map((s) => <Chip key={s.id} selected={s === subject} onClick={() => setPicked(s.id)}>{s.name}</Chip>)}
      </div>
      <h2 className="mb-4 mt-6 font-semibold">Pick a chapter</h2>
      {subject.chapters.length === 0 ? (
        <EmptyState icon="pencil" text={`No ${subject.name} questions here yet. Try another subject for now.`} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subject.chapters.map((c) => (
            <li key={c.name} className="min-w-0">
              <button
                type="button"
                disabled={Boolean(practice.starting)}
                onClick={() => practice.start(c.name, { subject: subject.id, chapter: c.name })}
                className="press lift flex h-full min-h-16 w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2 px-4 py-3 text-left [--press-scale:0.985]"
              >
                <span className="min-w-0">
                  <span className="block font-semibold wrap-break-word">{c.name}</span>
                  <span className="mt-0.5 block text-sm text-muted">{questions(c.questionCount)}</span>
                </span>
                <span className="shrink-0 text-(--metric-questions)">
                  {practice.starting === c.name ? <Spinner size={20} /> : <Icon name="pencil" size={20} />}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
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
