import Link from "next/link";

// Graduation-cap mark from design/eduhero.html
// href: where the mark links (the dashboard links it to its own home). Avash is amber on the
// dark site and the accent on light screens, where amber text is too faint.
export default function Logo({ onClick, href = "/" }) {
  return (
    <Link href={href} onClick={onClick} className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-extrabold tracking-tight sm:text-xl">
      <span className="grid size-9 place-items-center rounded-[11px] bg-linear-135 from-purple to-(--brand-pink-deep) shadow-glow sm:size-[38px]">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3 1.5 8.5 12 14l8.5-4.45V16h2V8.5L12 3Z" fill="#fff" />
          <path d="M5.5 11.6v4.1c0 1.9 2.9 3.8 6.5 3.8s6.5-1.9 6.5-3.8v-4.1L12 15l-6.5-3.4Z" fill="#fde68a" />
        </svg>
      </span>
      <span>
        Adommo <b className="font-extrabold text-accent in-data-[theme=dark]:text-amber">Avash</b>
      </span>
    </Link>
  );
}
