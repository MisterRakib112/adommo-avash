"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m, useInView } from "motion/react";
import { Chip, Container } from "@/components/ui";
import { dur, ease, exit } from "@/lib/motion";
import { Reveal, RevealGroup, RevealItem, SectionHeader } from "./Reveal";
import TeacherCard from "./TeacherCard";
import { useTeachers } from "./WebsiteProvider";

const ALL = "All";

// Phones: a swipe row that bleeds to the screen edges. From 640px: centred rows of 2, then 3.
const row = "-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 py-4 sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-5 sm:overflow-visible sm:px-0";
const cell = "w-[80vw] shrink-0 snap-center first:ml-auto last:mr-auto sm:mx-0! sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]";

// The section arrives every time you scroll down to it, not only the first time. The huge top margin
// counts everything above the screen as seen, so scrolling back up finds the cards already there.
const ARRIVE = { margin: "100000px 0px -20% 0px" };

// The row rises while its cards grow out of nothing, one after another. The rise is on the row, not
// on the cards, because the phone row cuts off what leaves it.
const rowMotion = {
  hidden: { y: 80, transition: { duration: dur.base } },
  shown: { y: 0, transition: { duration: 0.8, ease: ease.out, staggerChildren: 0.12 } },
};
const cardMotion = {
  hidden: { opacity: 0, scale: 0.5, transition: { duration: dur.base } },
  shown: { opacity: 1, scale: 1, transition: { duration: 0.8, ease: ease.out } },
};

export default function Teachers() {
  const teachers = useTeachers();
  const [filter, setFilter] = useState(ALL);
  const [filtered, setFiltered] = useState(false); // after the first filter click, new cards are simply there
  const section = useRef(null);
  const cards = useRef(null);
  const arrived = useInView(cards, ARRIVE);
  const empty = teachers?.length === 0;

  // Off screen: pause the rotating rings (CSS reads data-offscreen)
  useEffect(() => {
    if (empty) return;
    const io = new IntersectionObserver(([e]) => e.target.toggleAttribute("data-offscreen", !e.isIntersecting));
    io.observe(section.current);
    return () => io.disconnect();
  }, [empty]);

  if (empty) return null;

  const subjects = [...new Set((teachers ?? []).flatMap((t) => t.subjects))];
  const shown = (teachers ?? []).filter((t) => filter === ALL || t.subjects.includes(filter));

  return (
    <section ref={section} id="teachers" data-teachers data-offscreen="" aria-busy={!teachers} className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <SectionHeader
          eyebrow="Teachers"
          title="Meet your teachers"
          lead="Learn from teachers who know the SSC and HSC syllabus inside out."
          viewport={ARRIVE}
        />

        {subjects.length > 1 && (
          <Reveal role="group" aria-label="Filter teachers by subject" className="mb-6 flex flex-wrap justify-center gap-2" viewport={ARRIVE}>
            {[ALL, ...subjects].map((s) => (
              <Chip key={s} selected={s === filter} onClick={() => { setFilter(s); setFiltered(true); }}>
                {s}
              </Chip>
            ))}
          </Reveal>
        )}

        <div ref={cards}>
          <AnimatePresence mode="wait">
            <m.div
              key={teachers ? filter : "loading"}
              initial={filtered ? { opacity: 0, scale: 0.98 } : false}
              animate={{ opacity: 1, scale: 1, transition: { duration: dur.base, ease: ease.out } }}
              exit={{ opacity: 0, scale: 0.98, transition: { duration: exit(dur.fast), ease: ease.out } }}
            >
              {teachers ? (
                <RevealGroup as="ul" className={row} variants={rowMotion} initial={filtered ? false : "hidden"} whileInView={undefined} animate={arrived ? "shown" : "hidden"}>
                  {shown.map((t) => (
                    <RevealItem as="li" key={t.id} className={cell} variants={cardMotion}>
                      {/* Loaded from this website, not the API: app/api/public/teachers/[id]/photo */}
                      <TeacherCard {...t} photo={t.photoUrl?.replace("/?", "?")} />
                    </RevealItem>
                  ))}
                </RevealGroup>
              ) : (
                <>
                  <p className="sr-only">Loading teachers</p>
                  <div aria-hidden="true" className={row}>
                    {[1, 2, 3].map((i) => (
                      <div key={i} className={`${cell} flex h-80 flex-col items-center gap-4 rounded-3xl border border-line bg-surface p-6 motion-safe:animate-pulse`}>
                        <div className="size-28 rounded-full bg-surface-2" />
                        <div className="mt-2 h-5 w-36 rounded-full bg-surface-2" />
                        <div className="h-4 w-48 max-w-full rounded-full bg-surface-2" />
                        <div className="h-4 w-full rounded-full bg-surface-2" />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </m.div>
          </AnimatePresence>
        </div>
      </Container>
    </section>
  );
}
