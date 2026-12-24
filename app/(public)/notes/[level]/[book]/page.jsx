import { notFound, redirect } from "next/navigation";
import { BOOKS, chapterHref, findBook } from "@/lib/notes";

export const generateStaticParams = () => BOOKS.map((b) => ({ level: b.level, book: b.slug }));

// A subject opens on its first chapter
export default async function BookPage({ params }) {
  const { level, book: slug } = await params;
  const book = findBook(level, slug);
  if (!book) notFound();
  redirect(chapterHref(book));
}
