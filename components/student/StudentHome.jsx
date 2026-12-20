"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import EmptyState from "@/components/EmptyState";
import LoadState from "@/components/LoadState";
import Icon from "@/components/landing/Icon";
import { Heatmap, RingProgress, WeekStrip } from "@/components/charts";
import ProgressTabs from "@/components/student/ProgressTabs";
import { useAuth } from "@/context/AuthContext";
import { dhakaClock, formatExamTime, formatTime, toMinutes } from "@/lib/time";
import { useApi } from "@/lib/useApi";
import { useNow } from "@/lib/useNow";

// The student's home page. Everything except the progress charts comes from GET /api/student/overview/.
export default function StudentHome() {
  const { user } = useAuth();
  const now = useNow();
  const { data, error, reload } = useApi("/student/overview/");
  const clock = now && dhakaClock(now);
  const minutes = clock?.minutes;

  // The class ended, or a new day began while the page was open: ask for fresh data (again each minute until it changes)
  const next = data?.nextClass;
  const ended = Boolean(next) && minutes >= toMinutes(next.end);
  const stale = Boolean(data && clock) && (ended || clock.date !== data.today.date);
  useEffect(() => {
    if (stale) reload();
  }, [stale, minutes, reload]);

  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <Greeting name={user.name} batch={user.batchName} minutes={minutes} streak={data?.streak.current} />
      {/* With data on screen, a failed refresh stays silent; the next one fixes it */}
      <LoadState loading={false} error={data ? null : error} onRetry={reload}>
        {data ? (
          <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
            <NextClass next={ended ? null : next} minutes={minutes} />
            <Goals key={data.today.date} today={data.today} metrics={data.enabledMetrics} userId={user.id} />
            <Week days={data.week} today={data.today.date} streak={data.streak.current} />
            <QuickActions />
            <div className="min-w-0 lg:col-span-2"><UpcomingExams exams={data.upcomingExams} now={now} /></div>
            <ProgressTabs studyGoal={data.today.goals.dailyStudyMinutes} />
            <StudyMap days={data.heatmap} />
          </div>
        ) : (
          <Skeletons />
        )}
      </LoadState>
    </div>
  );
}

// "Md. Rakib Khan" -> "Rakib"
const firstName = (name) => name.split(/\s+/).find((w) => !/^(md|mst|mr|mrs|ms|dr)\.?$/i.test(w)) ?? name;

function Greeting({ name, batch, minutes, streak }) {
  const part = minutes >= 17 * 60 || minutes < 4 * 60 ? "evening" : minutes >= 12 * 60 ? "afternoon" : "morning";
  return (
    <div>
      <h1 className="text-2xl font-bold wrap-break-word md:text-3xl">Good {part}, {firstName(name)}</h1>
      <div className="mt-3 flex min-h-9 flex-wrap items-center gap-2">
        {batch && <span className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium">{batch}</span>}
        {streak !== undefined && (
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 text-sm font-semibold">
            <span className={`grid size-7 place-items-center rounded-full ${streak ? "bg-linear-135 from-(--metric-streak-from) to-(--metric-streak-to) text-canvas" : "bg-surface-2 text-muted"}`}>
              <Icon name="flame" size={18} />
            </span>
            {streak ? `${streak}-day streak` : "Start your streak today"}
          </span>
        )}
      </div>
    </div>
  );
}

// 42 -> "42 min"   80 -> "1 h 20 min"
const duration = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`);

function NextClass({ next, minutes }) {
  const routine = { href: "/student/routine", label: "My routine" };
  if (!next) return <Card title="Next class"><EmptyState icon="calendar" text="No more classes today" action={routine} /></Card>;

  // From the clock, not from isLive, so the card switches by itself when the class starts
  const live = minutes >= toMinutes(next.start);
  return (
    <Card
      title={live ? "Your class now" : "Next class"}
      action={live ? <Badge color="green"><span className="live-dot mr-1" aria-hidden="true" />Live now</Badge> : null}
      className="flex flex-col"
    >
      <p className="text-2xl font-bold text-cyan wrap-break-word">{next.subject}</p>
      <p className="mt-1 text-sm text-muted">{next.teacher} · {next.room}</p>
      <p className="mt-1 text-sm text-muted">{formatTime(next.start)} - {formatTime(next.end)}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
        <p className="text-lg font-semibold tabular-nums">
          {live ? `Ends in ${duration(toMinutes(next.end) - minutes)}` : `Starts in ${duration(toMinutes(next.start) - minutes)}`}
        </p>
        <Link href={routine.href} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline-offset-4 hover:underline">{routine.label}</Link>
      </div>
    </Card>
  );
}

const METRICS = {
  questions: { label: "Questions", color: "var(--metric-questions)", value: "questionsAnswered", goal: "dailyQuestions" },
  study: { label: "Study time", color: "var(--metric-study)", value: "studyMinutes", goal: "dailyStudyMinutes", unit: "min" },
  video: { label: "Videos", color: "var(--metric-video)", value: "videoMinutes", goal: "dailyVideoMinutes", unit: "min" },
};

function Goals({ today, metrics, userId }) {
  const list = metrics.map((key) => ({ key, ...METRICS[key], value: today[METRICS[key].value], goal: today.goals[METRICS[key].goal] }));
  const done = list.some((m) => m.key !== "video" && m.value >= m.goal);
  const started = list.some((m) => m.value > 0);
  return (
    <Card title="Today's goals">
      <div className="flex flex-wrap justify-around gap-4">
        {list.map((m) => <GoalRing key={m.key} {...m} storageKey={`avash_goal_${userId}_${m.key}_${today.date}`} />)}
      </div>
      <p className="mt-4 text-center text-sm text-muted">
        {done ? "Goal met today. Great work!" : started ? "Good start! Reach one of these goals and today counts." : "A fresh day. One question is enough to get going."}
      </p>
    </Card>
  );
}

function wasCelebrated(key) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return true; // storage blocked: skip it, or it would play on every visit
  }
}

// The pop and glow play once per goal per day, remembered in this browser
function GoalRing({ label, color, value, goal, unit, storageKey }) {
  const [celebrated, setCelebrated] = useState(() => wasCelebrated(storageKey));
  const full = value >= goal;
  useEffect(() => {
    if (!full) return;
    try {
      localStorage.setItem(storageKey, "1");
    } catch {}
  }, [full, storageKey]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={full && !celebrated ? "ring-done" : ""} onAnimationEnd={(e) => e.animationName === "ring-pop" && setCelebrated(true)}>
        <RingProgress label={label} value={value} max={goal} unit={unit} color={color} />
      </div>
      <p className="flex items-center gap-1 text-sm font-semibold">
        {full && <Icon name="check" size={16} className="text-success" />}
        {label}
      </p>
    </div>
  );
}

function Week({ days, today, streak }) {
  const metToday = days.some((d) => d.date === today && d.status === "met");
  const left = days.filter((d) => d.status === "future" || (d.date === today && !["met", "off"].includes(d.status))).length;
  const met = days.filter((d) => d.status === "met").length;

  let message = "Enjoy your day off. A new week starts on Saturday.";
  if (left > 0 && streak > 0) message = `Meet your goal ${left} more ${left === 1 ? "day" : "days"} to keep your streak going.`;
  else if (left > 0) message = "Meet your goal today and a new streak begins.";
  else if (metToday) message = "That's the week done. Enjoy your Friday!";

  return (
    <Card title="This week" className="flex flex-col">
      <div className="my-auto">
        <WeekStrip label={`This week: goal met on ${met} ${met === 1 ? "day" : "days"}`} days={days} today={today} />
        <p className="mt-4 text-center text-sm text-muted">{message}</p>
      </div>
    </Card>
  );
}

const ACTIONS = [
  { label: "Practice 10 questions", href: "/student/practice", icon: "pencil", color: "var(--metric-questions)", soon: true },
  { label: "My routine", href: "/student/routine", icon: "calendar", color: "var(--metric-study)" },
  { label: "Mistake book", href: "/student/mistakes", icon: "book", color: "var(--metric-wrong)", soon: true },
  { label: "Ask a teacher", href: "/student/ask", icon: "ask", color: "var(--metric-exams)", soon: true },
];

function QuickActions() {
  return (
    <Card title="Quick actions">
      <ul className="grid grid-cols-2 gap-3">
        {ACTIONS.map((a) => (
          <li key={a.href}>
            <Link href={a.href} className="press lift flex h-full min-h-24 flex-col justify-between gap-3 rounded-2xl border border-line bg-surface-2 p-3 text-sm font-semibold">
              <span className="flex items-start justify-between">
                <span style={{ color: a.color }}><Icon name={a.icon} /></span>
                {a.soon && <Badge>Soon</Badge>}
              </span>
              {a.label}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// "in 25 min", "in 5 h", "tomorrow", "in 2 days" (Dhaka days)
function timeUntil(ms, now) {
  const min = Math.ceil((ms - now) / 60_000);
  if (min <= 0) return "starting now";
  if (min < 60) return `in ${min} min`;
  if (min < 24 * 60) return `in ${Math.floor(min / 60)} h`;
  const days = Math.round((new Date(dhakaClock(ms).date) - new Date(dhakaClock(now).date)) / 86_400_000);
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

function UpcomingExams({ exams, now }) {
  return (
    <Card title="Upcoming exams">
      {exams.length === 0 ? (
        <EmptyState icon="clipboard" text="No exams scheduled yet." />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {exams.map((e) => (
            <li key={e.id} className="rounded-2xl border border-line bg-surface-2 p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-semibold wrap-break-word">{e.title}</p>
                <Badge color="yellow" className="shrink-0">{timeUntil(new Date(e.startAt).getTime(), now)}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted">{e.subject} · {e.durationMinutes} min</p>
              <p className="mt-1 text-sm text-muted">{formatExamTime(e.startAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function StudyMap({ days }) {
  const total = days.reduce((sum, d) => sum + d.minutes, 0);
  return (
    <Card title="Last 12 weeks" className="min-w-0">
      {total ? (
        <Heatmap label={`Study time, last 12 weeks: ${total} minutes in total`} days={days} />
      ) : (
        <EmptyState icon="sparkles" text="Each day you study lights up a square here. Today can be your first." />
      )}
    </Card>
  );
}

// The free server can take a while to wake up, so the page keeps its shape while it waits
function Skeletons() {
  return (
    <div role="status" className="grid gap-4 md:gap-6 lg:grid-cols-2">
      <span className="sr-only">Loading your dashboard</span>
      {["min-h-52", "min-h-60", "min-h-44", "min-h-72", "min-h-40 lg:col-span-2", "min-h-96", "min-h-80"].map((size) => (
        <div key={size} className={`rounded-2xl border border-line bg-surface motion-safe:animate-pulse ${size}`} />
      ))}
    </div>
  );
}
