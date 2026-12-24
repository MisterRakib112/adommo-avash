import { parseNotes } from "./parseNotes";
import hscPhysics1 from "@/content/notes/hsc/physics-1st-paper.md";
import hscPhysics2 from "@/content/notes/hsc/physics-2nd-paper.md";
import hscChemistry1 from "@/content/notes/hsc/chemistry-1st-paper.md";
import hscChemistry2 from "@/content/notes/hsc/chemistry-2nd-paper.md";
import hscBiology1 from "@/content/notes/hsc/biology-1st-paper.md";
import hscBiology2 from "@/content/notes/hsc/biology-2nd-paper.md";
import hscMath1 from "@/content/notes/hsc/higher-math-1st-paper.md";
import hscStraightLine from "@/content/notes/hsc/higher-math-1st-paper/straight-line.md";
import hscPermutations from "@/content/notes/hsc/higher-math-1st-paper/permutations-and-combinations.md";
import hscMath2 from "@/content/notes/hsc/higher-math-2nd-paper.md";
import hscIct from "@/content/notes/hsc/ict.md";
import sscPhysics from "@/content/notes/ssc/physics.md";
import sscChemistry from "@/content/notes/ssc/chemistry.md";
import sscBiology from "@/content/notes/ssc/biology.md";
import sscHigherMath from "@/content/notes/ssc/higher-math.md";
import sscGeneralMath from "@/content/notes/ssc/general-math.md";
import sscIct from "@/content/notes/ssc/ict.md";

// Chapters with full notes. Each "# " part of the file is a page under the chapter (…/straight-line/1),
// and each type in it is a page under that part (…/straight-line/1/5). A part without types, like a quiz, is one page.
// To add one, import its file and list it here by the address of its chapter.
const PARTS = {
  "/notes/hsc/higher-math-1st-paper/straight-line": hscStraightLine,
  "/notes/hsc/higher-math-1st-paper/permutations-and-combinations": hscPermutations,
};

// Use in server components only: a client component importing this would send every note to the browser.
export const BOOKS = [
  { level: "hsc", subject: "Physics", paper: "1st Paper", slug: "physics-1st-paper", icon: "atom", text: hscPhysics1 },
  { level: "hsc", subject: "Physics", paper: "2nd Paper", slug: "physics-2nd-paper", icon: "atom", text: hscPhysics2 },
  { level: "hsc", subject: "Chemistry", paper: "1st Paper", slug: "chemistry-1st-paper", icon: "flask", text: hscChemistry1 },
  { level: "hsc", subject: "Chemistry", paper: "2nd Paper", slug: "chemistry-2nd-paper", icon: "flask", text: hscChemistry2 },
  { level: "hsc", subject: "Biology", paper: "1st Paper", slug: "biology-1st-paper", icon: "leaf", text: hscBiology1 },
  { level: "hsc", subject: "Biology", paper: "2nd Paper", slug: "biology-2nd-paper", icon: "leaf", text: hscBiology2 },
  { level: "hsc", subject: "Higher Math", paper: "1st Paper", slug: "higher-math-1st-paper", icon: "sigma", text: hscMath1 },
  { level: "hsc", subject: "Higher Math", paper: "2nd Paper", slug: "higher-math-2nd-paper", icon: "sigma", text: hscMath2 },
  { level: "hsc", subject: "ICT", slug: "ict", icon: "code", text: hscIct },
  { level: "ssc", subject: "Physics", slug: "physics", icon: "atom", text: sscPhysics },
  { level: "ssc", subject: "Chemistry", slug: "chemistry", icon: "flask", text: sscChemistry },
  { level: "ssc", subject: "Biology", slug: "biology", icon: "leaf", text: sscBiology },
  { level: "ssc", subject: "Higher Math", slug: "higher-math", icon: "sigma", text: sscHigherMath },
  { level: "ssc", subject: "General Math", slug: "general-math", icon: "calculator", text: sscGeneralMath },
  { level: "ssc", subject: "ICT", slug: "ict", icon: "code", text: sscIct },
].map(({ text, ...book }) => ({
  ...book,
  title: book.paper ? `${book.subject} ${book.paper}` : book.subject,
  chapters: parseNotes(text).map((chapter) => {
    const parts = PARTS[chapterHref(book, chapter)];
    return parts ? { ...chapter, parts: parseNotes(parts) } : chapter;
  }),
}));

export const LEVELS = ["hsc", "ssc"];
export const findBook = (level, slug) => BOOKS.find((b) => b.level === level && b.slug === slug);
// Not an arrow function: BOOKS above already uses it while this file loads
export function chapterHref(book, chapter = book.chapters[0]) {
  return `/notes/${book.level}/${book.slug}/${chapter.slug}`;
}

// The part a …/[chapter]/[part] address points to, or undefined
export function findPart({ level, book: bookSlug, chapter: slug, part: number }) {
  const book = findBook(level, bookSlug);
  const chapter = book?.chapters.find((c) => c.slug === slug);
  const index = chapter?.parts?.findIndex((_, i) => String(i + 1) === number) ?? -1;
  if (index < 0) return undefined;
  const href = chapterHref(book, chapter);
  return { book, chapter, index, part: chapter.parts[index], chapterLink: href, href: `${href}/${number}` };
}

// 12 -> "১২"
export const bangla = (number) => Number(number).toLocaleString("bn");
