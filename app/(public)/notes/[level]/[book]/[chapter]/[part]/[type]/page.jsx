import Link from "next/link";
import { notFound } from "next/navigation";
import PageTransition from "@/components/landing/PageTransition";
import NoteBody from "@/components/notes/NoteBody";
import PageNumbers from "@/components/notes/PageNumbers";
import { BOOKS, bangla, findPart } from "@/lib/notes";

export const generateStaticParams = () =>
  BOOKS.flatMap((b) =>
    b.chapters.flatMap((c) =>
      (c.parts ?? []).flatMap((part, i) =>
        part.types.map((t) => ({ level: b.level, book: b.slug, chapter: c.slug, part: String(i + 1), type: t.number })),
      ),
    ),
  );

// Built ahead of time, like the chapters
export const instant = false;

async function load(params) {
  const { type: number, ...rest } = await params;
  const found = findPart(rest);
  const at = found?.part.types.findIndex((t) => t.number === number) ?? -1;
  if (at < 0) notFound();
  return { ...found, at, type: found.part.types[at] };
}

export async function generateMetadata({ params }) {
  const { book, chapter, type } = await load(params);
  return {
    title: `${type.title} | ${chapter.title} | ${book.level.toUpperCase()} ${book.title} | Adommo Avash`,
    description: type.intro.replace(/[$*]/g, ""),
  };
}

export default async function TypePage({ params }) {
  const { chapter, index, part, at, type, chapterLink, href } = await load(params);
  const before = part.types[at - 1];
  const after = part.types[at + 1];
  const nextPart = chapter.parts[index + 1];

  let next = { href: chapterLink, label: "সব ভাগ", title: chapter.title };
  if (after) next = { href: `${href}/${after.number}`, label: "পরের টাইপ", title: after.title };
  else if (nextPart) next = { href: `${chapterLink}/${index + 2}`, label: "পরের ভাগ", title: nextPart.title };

  return (
    <PageTransition>
      <div lang="bn">
        <article className="rounded-3xl border border-line bg-surface/60 p-5 shadow-card sm:p-8">
          <p className="text-sm font-semibold text-accent">
            <Link href={chapterLink} className="underline-offset-4 hover:underline">{chapter.title}</Link> ·{" "}
            <Link href={href} className="underline-offset-4 hover:underline">ভাগ {bangla(index + 1)}: {part.title}</Link>
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-balance sm:text-4xl">{type.title}</h1>
          <NoteBody intro={type.intro} sections={type.sections} />
        </article>
        <PageNumbers
          href={href}
          types={part.types}
          current={type.number}
          previous={before ? { href: `${href}/${before.number}`, label: "আগের টাইপ", title: before.title } : { href, label: "ভাগের শুরু", title: part.title }}
          next={next}
        />
      </div>
    </PageTransition>
  );
}
