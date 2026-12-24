import Link from "next/link";
import { notFound } from "next/navigation";
import Icon from "@/components/landing/Icon";
import PageTransition from "@/components/landing/PageTransition";
import Breadcrumb from "@/components/notes/Breadcrumb";
import { BOOKS, LEVELS, chapterHref } from "@/lib/notes";

export const generateStaticParams = () => LEVELS.map((level) => ({ level }));

// Notes are built ahead of time, so opening one may wait for it instead of showing a loading screen
export const instant = false;

export async function generateMetadata({ params }) {
  const name = (await params).level.toUpperCase();
  return {
    title: `${name} notes by subject | Adommo Avash`,
    description: `Chapter-wise ${name} notes for science students: physics, chemistry, biology, math and ICT.`,
  };
}

export default async function LevelPage({ params }) {
  const { level } = await params;
  if (!LEVELS.includes(level)) notFound();
  const subjects = Object.entries(Object.groupBy(BOOKS.filter((b) => b.level === level), (b) => b.subject));

  return (
    <PageTransition>
      <Breadcrumb current={level.toUpperCase()} />
      <h1 className="mb-8 text-title font-extrabold">{level.toUpperCase()} notes</h1>
      <ul className="grid gap-5 md:grid-cols-2">
        {subjects.map(([subject, books]) => (
          <li key={subject} className="rounded-3xl border border-line bg-surface/60 p-6 shadow-card">
            <div className="flex items-center gap-4">
              <span className="grid size-12 place-items-center rounded-2xl bg-accent/12 text-accent">
                <Icon name={books[0].icon} />
              </span>
              <h2 className="text-xl font-bold">{subject}</h2>
            </div>
            <ul className="mt-5 space-y-3">
              {books.map((book) => (
                <li key={book.slug}>
                  <Link
                    href={chapterHref(book)}
                    className="press flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-surface-2/60 px-4 [--press-scale:0.985] hover:border-line-strong"
                  >
                    <span className="font-semibold">
                      <span className="sr-only">{subject} </span>
                      {book.paper ?? "Read notes"}
                    </span>
                    <span className="ml-auto text-sm text-muted">{book.chapters.length} chapters</span>
                    <Icon name="next" size={18} className="text-accent" />
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </PageTransition>
  );
}
