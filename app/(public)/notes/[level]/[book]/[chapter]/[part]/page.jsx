import Link from "next/link";
import { notFound } from "next/navigation";
import PageTransition from "@/components/landing/PageTransition";
import NoteBody from "@/components/notes/NoteBody";
import { buttonClass } from "@/components/ui";
import { BOOKS, chapterHref, findBook } from "@/lib/notes";

export const generateStaticParams = () =>
  BOOKS.flatMap((b) =>
    b.chapters.flatMap((c) =>
      (c.parts ?? []).map((_, i) => ({ level: b.level, book: b.slug, chapter: c.slug, part: String(i + 1) })),
    ),
  );

// Built ahead of time, like the chapters
export const instant = false;

async function load(params) {
  const { level, book: bookSlug, chapter: slug, part: number } = await params;
  const book = findBook(level, bookSlug);
  const chapter = book?.chapters.find((c) => c.slug === slug);
  const index = chapter?.parts?.findIndex((_, i) => String(i + 1) === number) ?? -1;
  if (index < 0) notFound();
  return { book, chapter, index, part: chapter.parts[index], href: chapterHref(book, chapter) };
}

export async function generateMetadata({ params }) {
  const { book, chapter, part } = await load(params);
  return {
    title: `${part.title} | ${chapter.title} | ${book.level.toUpperCase()} ${book.title} | Adommo Avash`,
    description: part.intro.replaceAll("$", ""),
  };
}

const bangla = (number) => number.toLocaleString("bn");

export default async function PartPage({ params }) {
  const { chapter, index, part, href } = await load(params);
  const previous = chapter.parts[index - 1];
  const next = chapter.parts[index + 1];
  const types = part.sections.filter((s) => s.id);

  return (
    <PageTransition>
      <div lang="bn">
        <article className="rounded-3xl border border-line bg-surface/60 p-5 shadow-card sm:p-8">
          <p className="text-sm font-semibold text-accent">
            <Link href={href} className="underline-offset-4 hover:underline">{chapter.title}</Link> · ভাগ {bangla(index + 1)}/{bangla(chapter.parts.length)}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-balance sm:text-4xl">{part.title}</h1>
          <NoteBody intro={part.intro} sections={part.sections}>
            {types.length > 0 && (
              <nav aria-label="এই ভাগের টাইপ" className="mt-6 rounded-2xl border border-line bg-canvas/50 p-4 sm:p-5">
                <h2 className="mb-2 font-bold">এই ভাগের টাইপ</h2>
                <ul className="gap-x-6 sm:columns-2">
                  {types.map(({ id, heading }) => (
                    <li key={id} className="break-inside-avoid">
                      <a href={`#${id}`} className="flex min-h-10 items-center py-1 text-sm text-muted hover:text-ink">{heading}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </NoteBody>
        </article>
        <nav aria-label="আগের ও পরের ভাগ" className="mt-6 flex justify-between gap-3">
          {previous && (
            <Link prefetch href={`${href}/${index}`} aria-label={`আগের ভাগ: ${previous.title}`} className={buttonClass("outline")}>
              <span aria-hidden="true">‹</span> আগের ভাগ
            </Link>
          )}
          <Link
            prefetch
            href={next ? `${href}/${index + 2}` : href}
            aria-label={next && `পরের ভাগ: ${next.title}`}
            className={buttonClass("primary", "md", "ml-auto")}
          >
            {next ? "পরের ভাগ" : "সব ভাগ"} <span aria-hidden="true">›</span>
          </Link>
        </nav>
      </div>
    </PageTransition>
  );
}
