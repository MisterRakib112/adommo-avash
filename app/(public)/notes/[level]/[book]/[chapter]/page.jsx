import Link from "next/link";
import { notFound } from "next/navigation";
import PageTransition from "@/components/landing/PageTransition";
import NoteBody from "@/components/notes/NoteBody";
import { buttonClass } from "@/components/ui";
import { BOOKS, bangla, chapterHref, findBook } from "@/lib/notes";

export const generateStaticParams = () =>
  BOOKS.flatMap((b) => b.chapters.map((c) => ({ level: b.level, book: b.slug, chapter: c.slug })));

// Notes are built ahead of time, so opening one may wait for it instead of showing a loading screen
export const instant = false;

async function load(params) {
  const { level, book: bookSlug, chapter: slug } = await params;
  const book = findBook(level, bookSlug);
  const index = book ? book.chapters.findIndex((c) => c.slug === slug) : -1;
  if (index < 0) notFound();
  return { book, index, chapter: book.chapters[index] };
}

export async function generateMetadata({ params }) {
  const { book, chapter } = await load(params);
  return {
    title: `${chapter.title} | ${book.level.toUpperCase()} ${book.title} notes | Adommo Avash`,
    description: chapter.intro.replaceAll("$", ""),
  };
}

export default async function ChapterPage({ params }) {
  const { book, index, chapter } = await load(params);
  const previous = book.chapters[index - 1];
  const next = book.chapters[index + 1];

  return (
    <PageTransition>
      <article lang={chapter.parts && "bn"} className="rounded-3xl border border-line bg-surface/60 p-5 shadow-card sm:p-8">
        <p className="text-sm font-semibold text-accent">
          Chapter {index + 1} of {book.chapters.length}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-balance sm:text-4xl">{chapter.title}</h1>
        <NoteBody intro={chapter.intro} sections={chapter.sections}>
          {chapter.parts && <Parts parts={chapter.parts} href={chapterHref(book, chapter)} />}
        </NoteBody>
      </article>
      {/* prefetch: the neighbouring chapters are loaded in advance, so they open at once */}
      <nav aria-label="Previous and next chapter" className="mt-6 flex justify-between gap-3">
        {previous && (
          <Link prefetch href={chapterHref(book, previous)} aria-label={`Previous: ${previous.title}`} className={buttonClass("outline")}>
            <span aria-hidden="true">‹</span> Previous
          </Link>
        )}
        <Link
          prefetch
          href={next ? chapterHref(book, next) : `/notes/${book.level}`}
          aria-label={next && `Next: ${next.title}`}
          className={buttonClass("primary", "md", "ml-auto")}
        >
          {next ? "Next" : "All subjects"} <span aria-hidden="true">›</span>
        </Link>
      </nav>
    </PageTransition>
  );
}

// Every part of a long chapter, each with its own start button
function Parts({ parts, href }) {
  return (
    <section className="mt-8">
      <h2 className="mb-4 text-xl font-bold">সব ভাগ</h2>
      <ol className="divide-y divide-line rounded-2xl border border-line bg-canvas/50">
        {parts.map(({ title, intro, types }, i) => (
          <li key={title} className="flex items-center justify-between gap-4 p-4">
            <div>
              <h3 className="font-semibold">ভাগ {bangla(i + 1)}: {title}</h3>
              <p className="text-sm text-muted">{types.length ? `টাইপ ${bangla(types[0].number)} থেকে ${bangla(types.at(-1).number)}` : intro}</p>
            </div>
            <Link href={`${href}/${i + 1}`} aria-label={`শুরু করো, ভাগ ${bangla(i + 1)}: ${title}`} className={buttonClass("primary", "md", "shrink-0")}>
              শুরু করো
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
