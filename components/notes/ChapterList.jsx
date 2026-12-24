"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

// Desktop: a list that stays beside the notes. Phones: folded behind a button above them.
export default function ChapterList({ chapters }) {
  const { chapter } = useParams();
  const [open, setOpen] = useState(false);

  return (
    <nav
      aria-label="Chapters"
      className="mb-5 self-start rounded-3xl border border-line bg-surface/60 p-2 shadow-card lg:sticky lg:top-24 lg:mb-0 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="chapter-list"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 w-full items-center justify-between px-3 font-semibold lg:hidden"
      >
        Chapters
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d={open ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
        </svg>
      </button>
      <ol id="chapter-list" className={`lg:block ${open ? "" : "hidden"}`}>
        {chapters.map((c, i) => (
          <li key={c.slug}>
            <Link
              href={c.href}
              onClick={() => setOpen(false)}
              aria-current={c.slug === chapter ? "page" : undefined}
              className="flex min-h-11 items-center gap-3 rounded-2xl px-3 py-2 text-sm text-muted hover:bg-ink/6 hover:text-ink aria-[current=page]:bg-accent/20 aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              <span className="w-5 shrink-0 text-right tabular-nums">{i + 1}</span>
              {c.title}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
