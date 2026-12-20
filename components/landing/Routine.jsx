"use client";
import { Badge, Container } from "@/components/ui";
import { dhakaClock } from "@/lib/time";
import { useNow } from "@/lib/useNow";
import { routine } from "./content";
import { RevealGroup, RevealItem, SectionHeader } from "./Reveal";

const SLOT = 90; // minutes; the last class is treated as running this long

// Index of the class running now, or of the next one, and which it is
export function currentClass(now) {
  if (now == null) return null;
  const live = routine.findIndex((r, i) => now >= r.start && now < (routine[i + 1]?.start ?? r.start + SLOT));
  if (live >= 0) return { index: live, live: true };
  const next = routine.findIndex((r) => now < r.start);
  return next >= 0 ? { index: next, live: false } : null;
}

export default function Routine() {
  const now = useNow();
  const cur = currentClass(now && dhakaClock(now).minutes);

  return (
    <section id="routine" className="scroll-mt-20 py-20 sm:py-28">
      <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <SectionHeader
          align="left"
          className="mb-0"
          eyebrow="Today's routine"
          title="The day's classes, in one place"
          lead="Published routines reach teachers and students with a notification. No more photos of paper in WhatsApp groups."
        />

        <RevealGroup className="rounded-3xl border border-line bg-surface/70 p-5 shadow-card sm:p-6">
          <RevealItem className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-bold">Today&apos;s Routine</h3>
              <p className="text-xs text-muted">Example routine</p>
            </div>
            <Badge color="green">Published</Badge>
          </RevealItem>

          <ol className="space-y-3">
            {routine.map((r, i) => {
              const mark = cur?.index === i ? cur : null;
              return (
                <RevealItem
                  as="li"
                  key={r.time}
                  className={`relative flex items-center justify-between gap-4 rounded-2xl border p-4 ${
                    mark?.live ? "border-success/50 bg-success/10" : "border-line bg-surface-2/60"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-semibold">
                      {r.subject}
                      {mark && (
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${mark.live ? "text-success" : "text-muted"}`}>
                          {mark.live && <span className="live-dot" aria-hidden="true" />}
                          {mark.live ? "Live now" : "Up next"}
                        </span>
                      )}
                    </p>
                    <p className="truncate text-sm text-muted">
                      {r.batch} · {r.teacher}
                    </p>
                  </div>
                  <time className="shrink-0 text-sm font-semibold tabular-nums text-accent">{r.time}</time>
                </RevealItem>
              );
            })}
          </ol>
        </RevealGroup>
      </Container>
    </section>
  );
}
