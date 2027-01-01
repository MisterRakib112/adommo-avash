"use client";
import { useState } from "react";
import Link from "next/link";
import { Button, Card, buttonClass } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import PracticeQuestion, { Explanation } from "@/components/student/PracticeQuestion";
import PracticeSet, { usePractice } from "@/components/student/PracticeSet";
import { useApi } from "@/lib/useApi";

const KINDS = {
  mistakes: {
    title: "Mistake book",
    about: "Questions to try again. Answer one correctly and it leaves the book.",
    retry: "Retry",
    icon: "book",
    empty: "No mistakes waiting. When an answer goes wrong, the question comes here for another try.",
    other: { href: "/student/bookmarks", label: "Bookmarks" },
  },
  bookmarks: {
    title: "Bookmarks",
    about: "Questions you saved. The answer shows once you have tried the question.",
    retry: "Practise",
    icon: "bookmark",
    empty: "No bookmarks yet. Tap Save on any practice question to keep it here.",
    other: { href: "/student/mistakes", label: "Mistake book" },
  },
};

// The mistake book and the bookmarks page: the same list, with a practice set made from it.
export default function SavedQuestions({ kind }) {
  const { title, about, retry, icon, empty, other } = KINDS[kind];
  const { data, error, reload } = useApi(`/student/${kind}/`);
  const practice = usePractice();

  if (practice.set) {
    return <PracticeSet key={practice.set.id} practice={practice} onExit={() => { practice.close(); reload(); }} />;
  }
  const set = Math.min(data?.count ?? 0, 10);
  return (
    <div className="mx-auto max-w-3xl space-y-4 md:space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-muted">{about}</p>
        </div>
        <Link href={other.href} className={buttonClass("outline")}>{other.label}</Link>
      </div>
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        {data?.count === 0 && <Card><EmptyState icon={icon} text={empty} action={{ href: "/student/practice", label: "Go to practice" }} /></Card>}
        {data?.count > 0 && (
          <>
            <Button size="lg" className="w-full sm:w-auto" loading={Boolean(practice.starting)} onClick={() => practice.start(title, { source: kind })}>
              {retry} {set} {set === 1 ? "question" : "questions"}
            </Button>
            {data.count > data.questions.length && <p className="text-sm text-muted">Showing the newest {data.questions.length} of {data.count}.</p>}
            <ul className="space-y-4">
              {data.questions.map((q) => <li key={q.id}><SavedQuestion question={q} /></li>)}
            </ul>
          </>
        )}
      </LoadState>
    </div>
  );
}

function SavedQuestion({ question }) {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <PracticeQuestion question={question} answer={open ? question.answer : null} />
      {question.answer && (
        <Button variant="outline" className="mt-4" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide answer" : "Show answer"}</Button>
      )}
      {open && <div className="mt-2"><Explanation text={question.answer.explanation} /></div>}
    </Card>
  );
}
