import Link from "next/link";
import PageTransition from "@/components/landing/PageTransition";
import { BOOKS, LEVELS } from "@/lib/notes";

export const metadata = {
  title: "SSC and HSC notes, chapter by chapter | Adommo Avash",
  description: "Short chapter-wise notes for SSC and HSC science students: physics, chemistry, biology, math and ICT.",
};

export default function NotesPage() {
  return (
    <PageTransition>
      <header className="mx-auto mb-12 max-w-2xl pt-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent">Notes</p>
        <h1 className="mt-3 text-title font-extrabold text-balance">Learn every chapter, step by step</h1>
        <p className="mt-4 text-lg leading-relaxed text-pretty text-muted">
          Short notes with key ideas, formulas and worked examples. Choose your class to start.
        </p>
      </header>
      <ul className="grid gap-5 sm:grid-cols-2">
        {LEVELS.map((level) => {
          const books = BOOKS.filter((b) => b.level === level);
          return (
            <li key={level}>
              <Link
                href={`/notes/${level}`}
                className="press lift block h-full rounded-3xl border border-line bg-surface/60 p-8 text-center shadow-card [--press-scale:0.985] sm:p-12"
              >
                <h2 className="text-display font-extrabold"><span className="text-gradient">{level.toUpperCase()}</span></h2>
                <p className="mt-5 leading-relaxed text-muted">{[...new Set(books.map((b) => b.subject))].join(", ")}</p>
                <p className="mt-2 text-sm font-semibold text-accent">
                  {books.reduce((sum, b) => sum + b.chapters.length, 0)} chapters
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </PageTransition>
  );
}
