"use client";
import { useEffect } from "react";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import Icon from "@/components/landing/Icon";
import { BarChart } from "@/components/charts";
import RoomBoard from "@/components/admin/RoomBoard";
import ScrollReveal from "@/components/shared/ScrollReveal";
import { useAuth } from "@/context/AuthContext";
import { dhakaClock, formatDay, formatExamTime, partOfDay, timeUntil, toMinutes } from "@/lib/time";
import { useApi } from "@/lib/useApi";
import { useNow } from "@/lib/useNow";

// The admin's home page. Everything comes from GET /api/dashboard/.
export default function AdminHome() {
  const { user } = useAuth();
  const now = useNow();
  const { data, error, reload } = useApi("/dashboard/");
  const clock = now && dhakaClock(now);

  // A new day began while the page was open: ask for fresh data (again each minute until it changes)
  const stale = Boolean(data?.date && clock) && clock.date !== data.date;
  useEffect(() => {
    if (stale) reload();
  }, [stale, clock?.minutes, reload]);

  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold wrap-break-word md:text-3xl">Good {partOfDay(clock?.minutes)}, {user.name}</h1>
        <p className="mt-1 min-h-6 text-muted">{data && clock && daySummary(data, clock)}</p>
      </div>
      {/* With data on screen, a failed refresh stays silent; the next one fixes it */}
      <LoadState loading={false} error={data ? null : error} onRetry={reload}>
        {data ? (
          <>
            <ScrollReveal>
              <Card title="Today's classes" action={<Link href="/admin/routine" className={textLink}>Open routine</Link>}>
                {data.todayClasses.length ? (
                  <RoomBoard classes={data.todayClasses} minutes={clock?.minutes} />
                ) : (
                  <EmptyState icon="calendar" text={data.today ? "No classes are published for today." : "Friday is the day off. A new week starts tomorrow."} />
                )}
              </Card>
            </ScrollReveal>
            <div className="grid gap-4 md:gap-6 xl:grid-cols-5">
              {/* The site can be newer than the API for a few minutes, so these three may be missing */}
              {data.waiting && <ScrollReveal order={1} className="min-w-0 xl:col-span-3"><Waiting waiting={data.waiting} /></ScrollReveal>}
              {data.nextExams && <ScrollReveal order={2} className="min-w-0 xl:col-span-2"><NextExams exams={data.nextExams.filter((e) => now < new Date(e.endAt).getTime())} now={now} /></ScrollReveal>}
              {data.studentsPerDay && <ScrollReveal order={1} className="min-w-0 xl:col-span-3"><Studying days={data.studentsPerDay} /></ScrollReveal>}
              <ScrollReveal order={2} className="min-w-0 xl:col-span-2"><Totals stats={data.stats} /></ScrollReveal>
            </div>
          </>
        ) : (
          <Skeletons />
        )}
      </LoadState>
    </div>
  );
}

const textLink = "-my-2.5 inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-accent underline-offset-4 hover:underline";
const rowLink = "press group -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 hover:bg-surface-2 [--press-scale:0.985]";
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// "Sunday 20 December. 5 classes today, 1 going on now."
function daySummary({ todayClasses }, { date, minutes }) {
  const day = new Date(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).replace(",", "");
  if (!todayClasses.length) return `${day}. No classes today.`;
  const live = todayClasses.filter((c) => minutes >= toMinutes(c.startTime) && minutes < toMinutes(c.endTime)).length;
  const left = todayClasses.filter((c) => minutes < toMinutes(c.endTime)).length;
  return `${day}. ${count(todayClasses.length, "class", "classes")} today, ${live ? `${live} going on now` : left ? `${left} still to come` : "all finished"}.`;
}

function Waiting({ waiting: w }) {
  const rows = [
    w.routineChanged && {
      href: "/admin/routine", icon: "calendar",
      text: "Routine changes are not published",
      note: "Teachers and students can't see them yet.",
    },
    w.questions > 0 && {
      href: "/admin/doubts", icon: "ask",
      text: `${count(w.questions, "student question")} without an answer`,
      note: `The oldest is from ${formatDay(dhakaClock(new Date(w.oldestQuestionAt).getTime()).date)}.`,
    },
    w.draftExams > 0 && {
      href: "/admin/exams", icon: "clipboard",
      text: `${count(w.draftExams, "draft exam")} in the next 7 days`,
      note: "Students see an exam only after it is published.",
    },
    w.availabilityRequests > 0 && {
      href: "/admin/availability", icon: "clock",
      text: count(w.availabilityRequests, "open availability request"),
      note: w.missingReplies ? `${count(w.missingReplies, "teacher reply", "teacher replies")} still missing.` : "Every teacher has replied.",
    },
  ].filter(Boolean);

  return (
    <Card title="Waiting for you" className="h-full">
      {rows.length === 0 ? (
        <EmptyState icon="check" text="Nothing is waiting. The routine is published and every question has an answer." />
      ) : (
        <ul className="space-y-1">
          {rows.map((r) => (
            <li key={r.href}>
              <Link href={r.href} className={rowLink}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><Icon name={r.icon} size={20} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{r.text}</span>
                  <span className="block text-sm text-muted">{r.note}</span>
                </span>
                <Icon name="next" size={18} className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function NextExams({ exams, now }) {
  return (
    <Card title="Upcoming exams" className="h-full" action={exams.length > 0 && <Link href="/admin/exams" className={textLink}>All exams</Link>}>
      {exams.length === 0 ? (
        <EmptyState icon="clipboard" text="No exams are coming up." action={{ href: "/admin/exams/new", label: "New exam" }} />
      ) : (
        <ul className="space-y-1">
          {exams.map((e) => {
            const start = new Date(e.startAt).getTime();
            const live = now >= start;
            return (
              <li key={e.id}>
                <Link href={`/admin/exams/${e.id}`} className={`${rowLink} items-start justify-between`}>
                  <span className="min-w-0">
                    <span className="block font-semibold wrap-break-word">{e.title}</span>
                    <span className="block text-sm text-muted">{e.subject}, {formatExamTime(e.startAt)}</span>
                    <span className="block text-sm text-muted">{e.batches.join(", ")}</span>
                  </span>
                  <Badge color={live ? "green" : "violet"} className="mt-0.5 shrink-0">
                    {live ? <><span className="live-dot mr-1" aria-hidden="true" />Live now</> : timeUntil(start, now)}
                  </Badge>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

const STUDENTS = [{ name: "Students", color: "var(--metric-students)" }];

function Studying({ days }) {
  return (
    <Card title="Students who studied" className="h-full">
      <p className="-mt-3 mb-4 text-sm text-muted">Each day, everyone who answered a question or studied for 10 minutes.</p>
      {days.some((d) => d.students) ? (
        <BarChart
          label={`Students who studied, last ${days.length} days`}
          series={STUDENTS}
          data={days.map((d) => ({ label: formatDay(d.date), tick: formatDay(d.date), values: [d.students], text: `${formatDay(d.date)}: ${count(d.students, "student")}` }))}
        />
      ) : (
        <EmptyState icon="chart" text="No student has studied here in the last 14 days. Their activity will show up by itself." />
      )}
    </Card>
  );
}

// The numbers that have a page of their own. The other ones are already on this page.
const TOTALS = {
  "Active students": { href: "/admin/students", icon: "user" },
  Teachers: { href: "/admin/teachers", icon: "board" },
  "Questions in bank": { href: "/admin/questions", icon: "book" },
};

function Totals({ stats }) {
  return (
    <Card title="Your center" className="h-full">
      <ul className="space-y-1">
        {stats.filter((s) => TOTALS[s.label]).map((s) => (
          <li key={s.label}>
            <Link href={TOTALS[s.label].href} className={rowLink}>
              <Icon name={TOTALS[s.label].icon} size={20} className="shrink-0 text-muted" />
              <span className="flex-1 text-sm">{s.label}</span>
              <span className="text-2xl font-bold tabular-nums">{s.value}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// The free server can take a while to wake up, so the page keeps its shape while it waits
function Skeletons() {
  return (
    <div role="status" className="grid gap-4 md:gap-6 xl:grid-cols-5">
      <span className="sr-only">Loading your dashboard</span>
      {["min-h-72 xl:col-span-5", "min-h-64 xl:col-span-3", "min-h-64 xl:col-span-2", "min-h-80 xl:col-span-3", "min-h-64 xl:col-span-2"].map((size, i) => (
        <div key={i} className={`rounded-2xl border border-line bg-surface motion-safe:animate-pulse ${size}`} />
      ))}
    </div>
  );
}
