"use client";
import { useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, m, useInView } from "motion/react";
import { Container } from "@/components/ui";
import { LEVELS, taka } from "@/lib/fees";
import { dur, ease, exit, rise } from "@/lib/motion";
import FeeCard from "./FeeCard";
import { RevealGroup, RevealItem, SectionHeader } from "./Reveal";
import { useFees } from "./WebsiteProvider";

const COUNT = 1.2; // seconds for the numbers
const MODE_FILTERS = { all: "All", online: "Online", offline: "Offline" };
const GROUPS = [
  { kind: "course", title: "Courses" },
  { kind: "model_test", title: "Model tests" },
];

const row = "flex flex-wrap justify-center gap-5";
const cell = "w-full sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]";

// Counts up once, when first seen. Screen readers get the final number, and an invisible copy
// reserves its width so nothing moves while the digits change.
function CountUp({ value }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!seen) {
      el.textContent = "0";
      return;
    }
    const controls = animate(0, value, { duration: COUNT, ease: ease.out, onUpdate: (v) => (el.textContent = taka(Math.round(v))) });
    return () => controls.stop();
  }, [seen, value]);

  return (
    <>
      <span className="sr-only">{taka(value)}</span>
      <span aria-hidden="true" className="inline-grid">
        <span className="invisible col-start-1 row-start-1">{taka(value)}</span>
        <span ref={ref} className="col-start-1 row-start-1">{taka(value)}</span>
      </span>
    </>
  );
}

// A row of options where exactly one is on
function Segmented({ label, options, value, onChange, small = false }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-2xl border border-line bg-surface p-1">
      {Object.entries(options).map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className={`press relative isolate min-h-11 rounded-xl font-semibold
            before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-(--dur-fast)
            aria-pressed:text-ink aria-pressed:before:opacity-100 not-aria-pressed:text-muted
            ${small ? "px-4 text-sm before:bg-accent/20" : "px-8 text-base before:[background:var(--primary-fill)] aria-pressed:text-white"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export default function Fees() {
  const plans = useFees();
  const [chosenLevel, setLevel] = useState("ssc");
  const [mode, setMode] = useState("all");
  const [changed, setChanged] = useState(false); // after the first click, cards crossfade and numbers stay still

  if (plans?.length === 0) return null;

  // "both" plans appear under SSC and under HSC. A level without plans has no tab.
  const levels = Object.fromEntries(["ssc", "hsc"].filter((l) => plans?.some((p) => p.level === l || p.level === "both")).map((l) => [l, LEVELS[l]]));
  const level = levels[chosenLevel] ? chosenLevel : Object.keys(levels)[0];
  const fits = (value, wanted) => value === wanted || value === "both";
  const shown = (plans ?? []).filter((p) => fits(p.level, level) && (mode === "all" || fits(p.mode, mode)));
  const choose = (set) => (value) => {
    set(value);
    setChanged(true);
  };

  return (
    <section id="fees" aria-busy={!plans} className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <SectionHeader eyebrow="Fees" title="Courses and fees" lead="Pick the course that fits you. All fees are in taka." />

        {plans && (
          <div className="mb-10 flex flex-col items-center gap-4">
            <Segmented label="Class" options={levels} value={level} onChange={choose(setLevel)} />
            <Segmented small label="Class type" options={MODE_FILTERS} value={mode} onChange={choose(setMode)} />
          </div>
        )}

        <AnimatePresence mode="wait">
          <m.div
            key={plans ? `${level} ${mode}` : "loading"}
            initial={changed ? { opacity: 0, y: rise.dashboard } : false}
            animate={{ opacity: 1, y: 0, transition: { duration: dur.base, ease: ease.out } }}
            exit={{ opacity: 0, transition: { duration: exit(dur.fast), ease: ease.out } }}
            className="space-y-12"
          >
            {!plans && (
              <>
                <p className="sr-only">Loading fees</p>
                <div aria-hidden="true" className={row}>
                  {[1, 2, 3].map((i) => (
                    <div key={i} className={`${cell} h-96 space-y-4 rounded-3xl border border-line bg-surface p-6 motion-safe:animate-pulse`}>
                      <div className="h-5 w-28 rounded-full bg-surface-2" />
                      <div className="h-6 w-48 max-w-full rounded-full bg-surface-2" />
                      <div className="h-10 w-36 rounded-full bg-surface-2" />
                      <div className="h-4 w-full rounded-full bg-surface-2" />
                    </div>
                  ))}
                </div>
              </>
            )}
            {plans && shown.length === 0 && (
              <p className="text-center text-muted">
                No {MODE_FILTERS[mode].toLowerCase()} courses for {LEVELS[level]} right now. Choose &ldquo;All&rdquo; to see the others.
              </p>
            )}
            {GROUPS.map(({ kind, title }) => {
              const group = shown.filter((p) => p.kind === kind);
              return group.length > 0 && (
                <div key={kind}>
                  <h3 className="mb-6 text-center text-2xl font-bold">{title}</h3>
                  <RevealGroup as="ul" className={row} {...(changed && { initial: false })}>
                    {group.map((p) => (
                      <RevealItem as="li" key={p.id} className={cell}>
                        <FeeCard {...p} amount={changed ? undefined : <CountUp value={p.price} />} />
                      </RevealItem>
                    ))}
                  </RevealGroup>
                </div>
              );
            })}
          </m.div>
        </AnimatePresence>
      </Container>
    </section>
  );
}
