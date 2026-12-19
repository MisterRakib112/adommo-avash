"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Chip, Container } from "@/components/ui";
import { API_URL } from "@/lib/api";
import { dur, ease, exit } from "@/lib/motion";
import { RevealGroup, RevealItem, SectionHeader } from "./Reveal";
import TeacherCard from "./TeacherCard";
import { useTeachers } from "./TeachersProvider";

const ALL = "All";
const SITE = API_URL.replace(/\/api\/?$/, ""); // photoUrl already starts with /api
const MAX_TILT = 6; // degrees

// Phones: a swipe row that bleeds to the screen edges. From 640px: centred rows of 2, then 3.
const row = "-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 py-4 sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-5 sm:overflow-visible sm:px-0";
const cell = "w-[80vw] shrink-0 snap-center first:ml-auto last:mr-auto sm:mx-0! sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]";

// Mouse only: the CSS reads --rx/--ry inside @media (hover: hover), see .teacher-card
function tilt(e) {
  const box = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width - 0.5;
  const y = (e.clientY - box.top) / box.height - 0.5;
  e.currentTarget.style.setProperty("--rx", `${(-y * 2 * MAX_TILT).toFixed(2)}deg`);
  e.currentTarget.style.setProperty("--ry", `${(x * 2 * MAX_TILT).toFixed(2)}deg`);
}

export default function Teachers() {
  const teachers = useTeachers();
  const [filter, setFilter] = useState(ALL);
  const [filtered, setFiltered] = useState(false); // after the first filter click, cards stop rising in
  const section = useRef(null);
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
        />

        {subjects.length > 1 && (
          <div role="group" aria-label="Filter teachers by subject" className="mb-6 flex flex-wrap justify-center gap-2">
            {[ALL, ...subjects].map((s) => (
              <Chip key={s} selected={s === filter} onClick={() => { setFilter(s); setFiltered(true); }}>
                {s}
              </Chip>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">
          <m.div
            key={teachers ? filter : "loading"}
            initial={filtered ? { opacity: 0, scale: 0.98 } : false}
            animate={{ opacity: 1, scale: 1, transition: { duration: dur.base, ease: ease.out } }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: exit(dur.fast), ease: ease.out } }}
          >
            {teachers ? (
              <RevealGroup as="ul" className={row} {...(filtered && { initial: false })}>
                {shown.map((t) => (
                  <RevealItem as="li" key={t.id} className={cell} onPointerMove={tilt}>
                    <TeacherCard {...t} photo={t.photoUrl && SITE + t.photoUrl} />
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
      </Container>
    </section>
  );
}
