"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Chip, Container, buttonClass } from "@/components/ui";
import { modules, roles } from "../content";
import HeroStage from "./HeroStage";

const HEADLINE = ["Run", "your", "coaching", "center", "online"];
const TYPED = ["routines", "online exams", "leaderboards", "script checking"];

export default function Hero() {
  const [role, setRole] = useState(roles[0]);

  return (
    // --accent follows the selected role: chip pill, caret, 3D platform and rings
    <section className="hero-bg relative isolate overflow-hidden" style={{ "--accent": role.color }}>
      <div className="hero-grid" aria-hidden="true" />
      <Container className="grid min-h-dvh items-center gap-6 pb-16 pt-24 lg:grid-cols-[1.02fr_1fr] lg:pt-28">
        <div className="relative z-10">
          <p className="rise-in inline-flex items-center gap-2 rounded-full border border-line bg-purple/12 px-3.5 py-1.5 text-sm text-ink">
            <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
            Coaching Center Management System
          </p>

          <h1 className="mt-5 text-display font-extrabold text-balance">
            {HEADLINE.map((w, i) => (
              <span key={w} className="rise-in inline-block" style={{ "--i": i + 1 }}>
                {w}
                {i < HEADLINE.length - 1 && " "}
              </span>
            ))}
          </h1>

          <TypedLine />

          <p className="rise-in mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg" style={{ "--i": 8 }}>
            Adommo Avash replaces paper routines and WhatsApp messages with one system for routines, exams,
            leaderboards and AI-assisted script checking.
          </p>

          <div className="rise-in mt-7" style={{ "--i": 9 }}>
            <p id="role-label" className="text-sm font-medium text-muted">I am a</p>
            {/* Equal-width chips, so one pill can slide between them with a CSS translate
                (compositor only; the 3D scene keeps the main thread busy) */}
            <div role="group" aria-labelledby="role-label" className="relative mt-2 grid w-fit grid-cols-3 gap-2">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-[calc((100%-1rem)/3)] rounded-2xl bg-accent/15 shadow-[inset_0_0_0_1px_var(--accent)] transition-[translate] duration-300 ease-in-out motion-reduce:transition-none"
                style={{ translate: `calc(${roles.indexOf(role)} * (100% + 0.5rem)) 0` }}
              />
              {roles.map((r) => (
                <Chip key={r.name} selected={r.name === role.name} onClick={() => setRole(r)} className="min-w-24 justify-center before:hidden">
                  {r.name}
                </Chip>
              ))}
            </div>
            <p aria-live="polite" className="mt-3 min-h-12 max-w-md text-sm leading-relaxed text-ink/85">
              {role.text}
            </p>
          </div>

          <div className="rise-in mt-6 flex flex-wrap gap-3" style={{ "--i": 10 }}>
            <Link href="#features" className={buttonClass("primary", "lg", "lift")}>
              Explore Features
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <Link href="#problems" className={buttonClass("outline", "lg", "lift")}>
              Why Adommo Avash?
            </Link>
          </div>
          <p className="rise-in mt-5 text-sm text-muted" style={{ "--i": 11 }}>
            Works on mobile and desktop, and can be installed on a phone.
          </p>
        </div>

        <HeroStage accent={role.color} modules={modules.map((mod) => ({ title: mod.short, text: mod.title }))} />
      </Container>
    </section>
  );
}

// "One system for routines|" with a typewriter. Screen readers get the full sentence once.
// Both versions are in the HTML and CSS picks one (motion-reduce:), so server and client match.
function TypedLine() {
  const el = useRef(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true;
    const node = el.current; // keep the node: the ref is cleared on unmount while a sleep is pending
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      await sleep(2400); // let the headline land first
      for (let i = 1; alive; i = (i + 1) % TYPED.length) {
        while (alive && node.textContent.length) {
          node.textContent = node.textContent.slice(0, -1);
          await sleep(40);
        }
        for (const ch of TYPED[i]) {
          if (!alive) return;
          node.textContent += ch;
          await sleep(80);
        }
        await sleep(2200);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <p className="rise-in mt-4 text-2xl font-bold tracking-tight sm:text-3xl" style={{ "--i": 7 }}>
      <span className="sr-only">One system for routines, online exams, leaderboards and script checking.</span>
      <span aria-hidden="true">
        One system for{" "}
        <span className="text-gradient hidden motion-reduce:inline">routines, exams and scripts</span>
        {/* Own line that never wraps: words of different lengths never change the height */}
        <span className="block whitespace-nowrap motion-reduce:hidden">
          <span ref={el} className="text-gradient">{TYPED[0]}</span>
          <span className="caret" />
        </span>
      </span>
    </p>
  );
}
