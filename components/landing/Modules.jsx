"use client";
import { useRef, useState } from "react";
import { m, useMotionValueEvent, useScroll } from "motion/react";
import { Badge, Container } from "@/components/ui";
import Icon from "./Icon";
import { modules } from "./content";
import { Reveal, SectionHeader } from "./Reveal";

// Same order and colours as the module planets in the hero
const TINTS = ["var(--brand-cyan)", "var(--brand-violet)", "var(--brand-pink)", "var(--brand-amber)"];

// Desktop: the text blocks scroll normally while a sticky panel beside them shows the module
// in the middle of the screen. Phones: plain stacked cards, no sticky part.
export default function Modules() {
  const [active, setActive] = useState(0);
  const listRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start center", "end center"] });

  // Active module follows scroll progress through the list, so even a jump lands on the right one
  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setActive(Math.min(modules.length - 1, Math.max(0, Math.floor(v * modules.length)))),
  );

  return (
    <section id="features" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <SectionHeader
          eyebrow="Features"
          title="Everything you need, on your phone"
        />

        <div className="lg:grid lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <ol ref={listRef} className="space-y-5 lg:space-y-0">
            {modules.map((mod, i) => (
              <li
                key={mod.title}
                data-active={i === active}
                className="lg:flex lg:min-h-[70vh] lg:items-center"
                style={{ "--tint": TINTS[i] }}
              >
                <Reveal className="w-full rounded-3xl border border-line bg-surface/60 p-6 shadow-card sm:p-8 lg:border-transparent lg:bg-transparent lg:p-0 lg:shadow-none">
                  <div className="transition-opacity duration-(--dur-slow) ease-out lg:in-data-[active=false]:opacity-35">
                    <div className="flex items-center gap-4">
                      <span className="grid size-12 place-items-center rounded-2xl bg-(--tint)/15 text-(--tint) lg:hidden">
                        <Icon name={mod.icon} />
                      </span>
                      <span className="font-semibold tabular-nums text-(--tint)">0{i + 1}</span>
                    </div>
                    <h3 className="mt-4 text-2xl font-bold sm:text-3xl">
                      {mod.title} {mod.soon && <Badge color="yellow" className="align-middle">Coming soon</Badge>}
                    </h3>
                    <ul className="mt-5 space-y-3">
                      {mod.points.map((pt) => (
                        <li key={pt} className="flex gap-3 leading-relaxed text-muted">
                          <Icon name="check" size={20} className="mt-0.5 shrink-0 text-(--tint)" />
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>

          {/* Decorative: everything it shows is in the text blocks */}
          <div className="hidden lg:block" aria-hidden="true">
            <div className="sticky top-[calc(50dvh-14rem+2.25rem)] h-[28rem]">
              <div className="relative h-full overflow-hidden rounded-[2rem] border border-line bg-surface/60 shadow-card">
                {modules.map((mod, i) => (
                  <div
                    key={mod.title}
                    data-active={i === active}
                    style={{ "--tint": TINTS[i] }}
                    className="absolute inset-0 grid place-content-center justify-items-center gap-6 translate-y-2 opacity-0 transition-[opacity,translate] duration-(--dur-fast) ease-out data-[active=true]:translate-y-0 data-[active=true]:delay-100 data-[active=true]:duration-(--dur-slow) data-[active=true]:opacity-100 motion-reduce:translate-y-0"
                  >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,color-mix(in_oklab,var(--tint)_28%,transparent),transparent_60%)]" />
                    <div className="relative grid size-40 place-items-center rounded-full border border-(--tint)/30">
                      <div className="absolute inset-4 rounded-full border border-(--tint)/20" />
                      <span className="grid size-24 place-items-center rounded-3xl bg-(--tint) text-canvas shadow-[0_20px_60px_-10px_var(--tint)]">
                        <Icon name={mod.icon} size={44} />
                      </span>
                    </div>
                    <div className="relative text-center">
                      <div className="flex items-center justify-center gap-3">
                        <p className="text-3xl font-extrabold">{mod.short}</p>
                        {mod.soon && <Badge color="yellow">Coming soon</Badge>}
                      </div>
                      <p className="mt-1 text-muted">{mod.title}</p>
                    </div>
                  </div>
                ))}

                <div className="absolute inset-x-8 bottom-7 flex items-center gap-4">
                  <span className="text-sm font-semibold tabular-nums text-muted">
                    0{active + 1} / 0{modules.length}
                  </span>
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-ink/10">
                    <m.div
                      className="h-full origin-left rounded-full bg-linear-to-r from-cyan via-violet to-pink"
                      style={{ scaleX: scrollYProgress }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
