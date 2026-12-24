import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { bangla } from "@/lib/notes";

// The end of every page of a part. Each type is one page, and its page number is the type's own number.
// `href` is the address of the part, `current` the type on this page. `previous` and `next` are { href, label, title }.
export default function PageNumbers({ href, types, current, previous, next }) {
  return (
    <nav aria-label="পৃষ্ঠা নম্বর" className="mt-6 flex flex-wrap items-center justify-between gap-3">
      {previous && (
        <Link prefetch href={previous.href} aria-label={`${previous.label}: ${previous.title}`} className={buttonClass("outline")}>
          <span aria-hidden="true">‹</span> {previous.label}
        </Link>
      )}
      <Link prefetch href={next.href} aria-label={`${next.label}: ${next.title}`} className={buttonClass("primary", "md", "ml-auto")}>
        {next.label} <span aria-hidden="true">›</span>
      </Link>
      {types.length > 0 && (
        <ol className="flex w-full flex-wrap justify-center gap-2 pt-2">
          {types.map(({ number, title }) => (
            <li key={number}>
              <Link
                href={`${href}/${number}`}
                aria-label={title}
                aria-current={number === current ? "page" : undefined}
                className="flex size-11 items-center justify-center rounded-xl border border-line bg-surface/60 font-semibold text-muted hover:bg-ink/6 hover:text-ink aria-[current=page]:border-accent aria-[current=page]:bg-accent/20 aria-[current=page]:text-ink"
              >
                {bangla(number)}
              </Link>
            </li>
          ))}
        </ol>
      )}
    </nav>
  );
}
