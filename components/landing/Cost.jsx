"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { animate, m, useInView } from "motion/react";
import { Badge, buttonClass, Container } from "@/components/ui";
import { ease } from "@/lib/motion";
import { cost } from "./content";
import { SectionHeader } from "./Reveal";

const fmt = (n) => n.toLocaleString("en-US");
const COUNT = 1.2; // seconds for numbers and bars

// Counts up once `start` is true. The HTML holds the final value (no JS, reduced motion,
// screen readers); an invisible copy reserves its width so the digits never shift layout.
function Num({ value, start }) {
  const ref = useRef(null);
  const reduce = useRef(true);

  useEffect(() => {
    reduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce.current) ref.current.textContent = "0";
  }, []);

  useEffect(() => {
    if (!start || reduce.current) return;
    const el = ref.current;
    const controls = animate(0, value, {
      duration: COUNT,
      ease: ease.out,
      onUpdate: (v) => (el.textContent = fmt(Math.round(v))),
    });
    return () => controls.stop();
  }, [start, value]);

  return (
    <span className="inline-grid tabular-nums">
      <span className="invisible col-start-1 row-start-1">{fmt(value)}</span>
      <span ref={ref} className="col-start-1 row-start-1 text-right">
        {fmt(value)}
      </span>
    </span>
  );
}

function Bar({ share, start, className, delay = 0 }) {
  return (
    <m.div
      className={`absolute inset-y-0 left-0 origin-left rounded-full ${className}`}
      style={{ width: `${share * 100}%` }}
      initial={{ scaleX: 0 }}
      animate={start ? { scaleX: 1 } : undefined}
      transition={{ duration: COUNT, ease: ease.out, delay }}
    />
  );
}

export default function Cost() {
  const ref = useRef(null);
  const start = useInView(ref, { once: true, margin: "0px 0px -20% 0px" });
  const { manual, aiLow, aiHigh } = cost;

  return (
    <section id="cost" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <SectionHeader
          eyebrow="Cost"
          title="Checking your CQ answers can cost less"
          lead="This is what checking costs the coaching center, not your fees. Estimate for about 200 scripts per month, with 3 CQ each."
        />

        <div ref={ref} className="mx-auto max-w-3xl">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-3xl border border-line bg-surface/60 p-6 shadow-card sm:p-7">
              <p className="text-sm font-semibold uppercase tracking-wide text-muted">Checked by hand</p>
              <p className="mt-3 text-4xl font-extrabold sm:text-5xl">
                <Num value={manual} start={start} /> <span className="text-2xl text-muted">tk</span>
              </p>
              <p className="mt-1 text-muted">per month</p>
            </div>
            <div className="rounded-3xl border border-accent/60 bg-accent/10 p-6 shadow-card sm:p-7">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-sm font-semibold uppercase tracking-wide text-accent">Checked with AI help</p>
                <Badge color="yellow">Coming soon</Badge>
              </div>
              <p className="mt-3 text-4xl font-extrabold sm:text-5xl">
                <Num value={aiLow} start={start} />
                <span className="text-muted">–</span>
                <Num value={aiHigh} start={start} /> <span className="text-2xl text-muted">tk</span>
              </p>
              <p className="mt-1 text-muted">per month, and your teacher approves every mark</p>
            </div>
          </div>

          {/* Same numbers as the cards above, drawn to scale */}
          <div aria-hidden="true" className="mt-8 space-y-4 rounded-3xl border border-line bg-surface/40 p-6 sm:p-7">
            <div>
              <div className="mb-2 flex justify-between text-sm text-muted">
                <span>By hand</span>
                <span className="tabular-nums">{fmt(manual)} tk</span>
              </div>
              <div className="relative h-3 rounded-full bg-ink/8">
                <Bar share={1} start={start} className="bg-ink/45" />
              </div>
            </div>
            <div>
              <div className="mb-2 flex justify-between text-sm text-muted">
                <span>With AI help</span>
                <span className="tabular-nums">
                  {fmt(aiLow)}–{fmt(aiHigh)} tk
                </span>
              </div>
              <div className="relative h-3 rounded-full bg-ink/8">
                <Bar share={aiHigh / manual} start={start} delay={0.1} className="bg-accent/35" />
                <Bar share={aiLow / manual} start={start} delay={0.1} className="bg-[linear-gradient(90deg,var(--brand-purple),var(--brand-pink))]" />
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link href="/register" className={buttonClass("primary", "lg", "lift w-full sm:w-auto")}>
              Create an account
            </Link>
            <Link href="/login" className={buttonClass("outline", "lg", "lift w-full sm:w-auto")}>
              Log in
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
