"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/landing/Icon";
import { NAV } from "@/lib/navConfig";

const tabs = NAV.student.filter((i) => i.tab);
const more = NAV.student.filter((i) => !i.tab);

// Phones only: the fixed bottom bar, and the "More" sheet with the other links.
export default function TabBar({ pathname, onLogout }) {
  const [openOn, setOpenOn] = useState(null); // the page it was opened on, so going to another page closes it
  const open = openOn === pathname;
  const moreButton = useRef(null);
  const sheet = useRef(null);

  // Escape closes the sheet and puts focus back on the button
  useEffect(() => {
    if (!open) return;
    sheet.current?.focus();
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      moreButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const tabClass = (active) =>
    `press flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active ? "text-accent" : "text-muted"}`;

  return (
    <div className="md:hidden">
      {/* Stays mounted so it can slide out as well as in; inert while closed */}
      <div data-open={open} inert={!open} className="group/sheet fixed inset-0 z-40 overflow-hidden not-data-[open=true]:pointer-events-none">
        <div
          className="absolute inset-0 touch-none bg-black/60 opacity-0 transition-opacity duration-[170ms] ease-out group-data-[open=true]/sheet:opacity-100 group-data-[open=true]/sheet:duration-(--dur-base)"
          onClick={() => setOpenOn(null)}
        />
        <div
          ref={sheet}
          role="dialog"
          aria-modal="true"
          aria-label="More"
          tabIndex={-1}
          className="absolute inset-x-0 bottom-0 max-h-[85dvh] translate-y-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-line bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-card outline-none transition-[translate,opacity] duration-[170ms] ease-drawer group-data-[open=true]/sheet:translate-y-0 group-data-[open=true]/sheet:duration-(--dur-base) motion-reduce:translate-y-0 motion-reduce:opacity-0 motion-reduce:group-data-[open=true]/sheet:opacity-100"
        >
          <div className="mb-2 flex items-center justify-between pl-2">
            <p className="font-semibold">More</p>
            <button onClick={() => { setOpenOn(null); moreButton.current?.focus(); }} aria-label="Close" className="press grid size-11 place-items-center rounded-xl text-muted">✕</button>
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {more.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpenOn(null)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`press flex min-h-14 items-center gap-3 rounded-2xl border border-line px-4 text-sm font-medium ${pathname === item.href ? "bg-accent/10 text-accent" : "bg-surface-2"}`}
                >
                  <Icon name={item.icon} size={20} className="shrink-0" />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <button onClick={onLogout} className="press mt-3 min-h-11 w-full rounded-2xl border border-line-strong text-sm font-semibold">Log out</button>
        </div>
      </div>

      <nav
        aria-label="Student"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
      >
        {tabs.map((item) => (
          <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className={tabClass(pathname === item.href)}>
            <Icon name={item.icon} size={22} />
            {item.tab}
          </Link>
        ))}
        <button ref={moreButton} onClick={() => setOpenOn(pathname)} aria-haspopup="dialog" aria-expanded={open} className={tabClass(more.some((i) => i.href === pathname))}>
          <Icon name="grid" size={22} />
          More
        </button>
      </nav>
    </div>
  );
}
