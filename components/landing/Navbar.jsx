"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import { buttonClass, Container } from "@/components/ui";
import { ease, dur, exit } from "@/lib/motion";
import { ColorButton, ColorSwatches } from "@/components/shared/ColorPicker";
import Logo from "./Logo";
import { useFees, useTeachers } from "./WebsiteProvider";

// The solid background and the progress bar are CSS scroll-driven animations (.nav-backdrop,
// .scroll-progress in globals.css): they run off the main thread, with no scroll listener.
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const hasTeachers = useTeachers()?.length > 0;
  const hasFees = useFees()?.length > 0;
  const links = [
    { label: "Why us", href: "/#problems" },
    { label: "Features", href: "/#features" },
    hasTeachers && { label: "Teachers", href: "/#teachers" }, // an empty section hides, so its link does too
    hasFees && { label: "Fees", href: "/#fees" },
    { label: "Notes", href: "/notes" },
  ].filter(Boolean);
  const menuButton = useRef(null);

  // Close on Escape and hand focus back to the button
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50" style={{ viewTransitionName: "site-header" }}>
      {/* Solid + blurred layer: its opacity follows the scroll, nothing else animates */}
      <div
        aria-hidden="true"
        className={`nav-backdrop absolute inset-0 border-b border-ink/8 bg-canvas/80 backdrop-blur-md ${open ? "opacity-100!" : ""}`}
      />
      <div aria-hidden="true" className="scroll-progress absolute inset-x-0 bottom-0 h-0.5 bg-linear-to-r from-cyan via-violet to-pink" />

      <Container as="nav" aria-label="Main" className="relative flex h-16 items-center gap-3 sm:h-[72px] sm:gap-6">
        <Logo onClick={close} />

        <ul className="ml-auto hidden gap-1 lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="rounded-lg px-3.5 py-2.5 text-sm text-muted hover:bg-ink/6 hover:text-ink">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          {/* Phones have no room for it: the colours are in the menu instead */}
          <div className="hidden sm:block"><ColorButton /></div>
          {/* wrapper hides it: buttonClass's own inline-flex would win over `hidden` */}
          <span className="hidden sm:contents">
            <Link href="/login" className={buttonClass("outline", "sm")}>
              Login
            </Link>
          </span>
          <Link href="/register" className={buttonClass("primary", "sm")}>
            Register
          </Link>
          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="press grid size-11 place-items-center rounded-xl border border-line lg:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </Container>

      <AnimatePresence>
        {open && (
          <>
            {/* Scrim: tap outside to close */}
            <m.button
              type="button"
              aria-label="Close menu"
              tabIndex={-1}
              onClick={close}
              className="fixed inset-0 top-16 -z-10 bg-canvas/60 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: dur.fast } }}
              exit={{ opacity: 0, pointerEvents: "none", transition: { duration: exit(dur.fast) } }}
            />
            <m.div
              id="mobile-menu"
              className="relative origin-top border-b border-line bg-canvas lg:hidden"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: dur.base, ease: ease.out } }}
              exit={{ opacity: 0, y: -8, pointerEvents: "none", transition: { duration: exit(dur.base), ease: ease.out } }}
            >
              <Container as="ul" className="py-3">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} onClick={close} className="flex min-h-12 items-center rounded-xl px-3 text-base font-medium hover:bg-ink/6">
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li className="mt-2 border-t border-line pt-3 sm:hidden">
                  <ColorSwatches />
                </li>
                <li className="mt-2 border-t border-line pt-4 pb-2">
                  <Link href="/login" onClick={close} className={buttonClass("outline", "md", "w-full")}>
                    Login
                  </Link>
                </li>
              </Container>
            </m.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
