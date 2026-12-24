import Link from "next/link";

const link = "inline-flex min-h-10 items-center hover:text-ink";

const Slash = () => <span aria-hidden="true" className="mr-2">/</span>;

// Notes / HSC / Physics 1st Paper
export default function Breadcrumb({ level, current }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
        <li><Link href="/notes" className={link}>Notes</Link></li>
        {level && <li><Slash /><Link href={`/notes/${level}`} className={link}>{level.toUpperCase()}</Link></li>}
        <li aria-current="page"><Slash /><span className="text-ink">{current}</span></li>
      </ol>
    </nav>
  );
}
