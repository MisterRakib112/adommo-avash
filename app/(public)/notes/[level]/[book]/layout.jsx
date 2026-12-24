import { notFound } from "next/navigation";
import Breadcrumb from "@/components/notes/Breadcrumb";
import ChapterList from "@/components/notes/ChapterList";
import { chapterHref, findBook } from "@/lib/notes";

// The chapter list lives here, not in the page, so it stays put while the chapter beside it changes
export default async function BookLayout({ children, params }) {
  const { level, book: slug } = await params;
  const book = findBook(level, slug);
  if (!book) notFound();

  return (
    <>
      <Breadcrumb level={level} current={book.title} />
      <div className="gap-8 lg:grid lg:grid-cols-[17rem_1fr]">
        <ChapterList chapters={book.chapters.map((c) => ({ slug: c.slug, title: c.title, href: chapterHref(book, c) }))} />
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}
