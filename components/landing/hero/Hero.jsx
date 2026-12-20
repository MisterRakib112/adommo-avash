"use client";
import Link from "next/link";
import { Container, buttonClass } from "@/components/ui";
import { modules } from "../content";
import { useFees } from "../WebsiteProvider";
import HeroStage from "./HeroStage";

const ACCENT = "#22d3ee"; // label dot, 3D platform, rings and light
const HEADLINE = ["Get", "ready", "for", "SSC", "and", "HSC,", "the", "smart", "way"];
const PLANETS = modules.map((mod) => ({ title: mod.short, text: mod.title }));

export default function Hero() {
  const noFees = useFees()?.length === 0; // then the fees section is not on the page

  return (
    <section className="hero-bg relative isolate overflow-hidden" style={{ "--accent": ACCENT }}>
      <div className="hero-grid" aria-hidden="true" />
      <Container className="grid min-h-dvh items-center gap-6 pb-16 pt-24 lg:grid-cols-[1.02fr_1fr] lg:pt-28">
        <div className="relative z-10">
          <p className="rise-in inline-flex items-center gap-2 rounded-full border border-line bg-purple/12 px-3.5 py-1.5 text-sm text-ink">
            <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
            SSC and HSC coaching
          </p>

          <h1 className="mt-5 text-display font-extrabold text-balance">
            {HEADLINE.map((w, i) => (
              <span key={w} className="rise-in inline-block" style={{ "--i": i + 1 }}>
                {w}
                {i < HEADLINE.length - 1 && " "}
              </span>
            ))}
          </h1>

          <p className="rise-in mt-4 text-2xl font-bold tracking-tight text-balance sm:text-3xl" style={{ "--i": 10 }}>
            <span className="text-gradient">Learn from experienced teachers and always know your next class.</span>
          </p>

          <p className="rise-in mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg" style={{ "--i": 11 }}>
            Join Adommo Avash for SSC and HSC courses, online or offline. Your class routine is on your phone, and you
            get a notification the moment it changes.
          </p>

          <div className="rise-in mt-7 flex flex-wrap gap-3" style={{ "--i": 12 }}>
            <Link href="/register" className={buttonClass("primary", "lg", "lift")}>
              Enroll now
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <Link href={noFees ? "#features" : "#fees"} className={buttonClass("outline", "lg", "lift")}>
              See courses and fees
            </Link>
          </div>
        </div>

        <HeroStage accent={ACCENT} modules={PLANETS} />
      </Container>
    </section>
  );
}
