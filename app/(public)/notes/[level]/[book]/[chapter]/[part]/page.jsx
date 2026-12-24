import Link from "next/link";
import { notFound } from "next/navigation";
import PageTransition from "@/components/landing/PageTransition";
import NoteBody from "@/components/notes/NoteBody";
import PageNumbers from "@/components/notes/PageNumbers";
import { BOOKS, bangla, findPart } from "@/lib/notes";

export const generateStaticParams = () =>
  BOOKS.flatMap((b) =>
    b.chapters.flatMap((c) =>
      (c.parts ?? []).map((_, i) => ({ level: b.level, book: b.slug, chapter: c.slug, part: String(i + 1) })),
    ),
  );

// Built ahead of time, like the chapters
export const instant = false;

const load = async (params) => findPart(await params) ?? notFound();

export async function generateMetadata({ params }) {
  const { book, chapter, part } = await load(params);
  return {
    title: `${part.title} | ${chapter.title} | ${book.level.toUpperCase()} ${book.title} | Adommo Avash`,
    description: part.intro.replaceAll("$", ""),
  };
}

// The first page of a part: what to know before its types. A part without types has only this page.
export default async function PartPage({ params }) {
  const { chapter, index, part, chapterLink, href } = await load(params);
  const before = chapter.parts[index - 1];
  const after = chapter.parts[index + 1];
  const [first] = part.types;

  let next = { href: chapterLink, label: "সব ভাগ", title: chapter.title };
  if (first) next = { href: `${href}/${first.number}`, label: "শুরু করো", title: first.title };
  else if (after) next = { href: `${chapterLink}/${index + 2}`, label: "পরের ভাগ", title: after.title };

  return (
    <PageTransition>
      <div lang="bn">
        <article className="rounded-3xl border border-line bg-surface/60 p-5 shadow-card sm:p-8">
          <p className="text-sm font-semibold text-accent">
            <Link href={chapterLink} className="underline-offset-4 hover:underline">{chapter.title}</Link> · ভাগ {bangla(index + 1)}/{bangla(chapter.parts.length)}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-balance sm:text-4xl">{part.title}</h1>
          <NoteBody intro={part.intro} sections={part.sections} />
          {first && (
            <section className="mt-8 rounded-2xl border border-line bg-canvas/50 p-4 sm:p-5">
              <h2 className="mb-2 text-xl font-bold">এই ভাগের টাইপ</h2>
              <ul className="gap-x-6 sm:columns-2">
                {part.types.map(({ number, title }) => (
                  <li key={number} className="break-inside-avoid">
                    <Link href={`${href}/${number}`} className="flex min-h-10 items-center py-1 text-muted hover:text-ink">{title}</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
        <PageNumbers
          href={href}
          types={part.types}
          previous={before && { href: `${chapterLink}/${index}`, label: "আগের ভাগ", title: before.title }}
          next={next}
        />
      </div>
    </PageTransition>
  );
}
