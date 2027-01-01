"use client";
import { useId, useState } from "react";
import { Card } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import { BarChart } from "@/components/charts";
import { dhakaClock, formatDay, weekdayShort } from "@/lib/time";
import { useApi } from "@/lib/useApi";

const TABS = [
  { key: "questions", label: "Questions" },
  { key: "exams", label: "Exams" },
  { key: "study", label: "Study time" },
];
const ANSWERS = [
  { name: "Correct", color: "var(--metric-correct)" },
  { name: "Wrong", color: "var(--metric-wrong)" },
];
const MARKS = [{ name: "Marks", color: "var(--metric-exams)" }];
const STUDY = [
  { name: "On this site", color: "var(--metric-study)" },
  { name: "Focus timer (logged by you)", color: "var(--metric-focus)" },
];

export default function ProgressTabs({ studyGoal }) {
  const id = useId();
  const [tab, setTab] = useState(0);
  const [days, setDays] = useState(7);
  const { data, error, reload } = useApi(`/student/activity/?days=${days}`);

  function onKeyDown(e) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = (tab + step + TABS.length) % TABS.length;
    setTab(next);
    e.currentTarget.children[next].focus();
  }

  return (
    <Card
      title="My progress"
      className="min-w-0"
      action={
        <div role="group" aria-label="Period" className={`flex rounded-xl bg-surface-2 p-1 ${TABS[tab].key === "exams" ? "invisible" : ""}`}>
          {[7, 30].map((n) => (
            <button key={n} onClick={() => setDays(n)} aria-pressed={days === n} className={`press relative h-9 rounded-lg px-3 text-xs font-semibold before:absolute before:-inset-y-1 before:inset-x-0 ${days === n ? "bg-purple text-white" : "text-muted"}`}>
              {n} days
            </button>
          ))}
        </div>
      }
    >
      <div className="relative shadow-[inset_0_-1px_0_var(--line)]">
        <div role="tablist" aria-label="My progress" onKeyDown={onKeyDown} className="grid grid-cols-3">
          {TABS.map((t, i) => (
            <button key={t.key} id={`${id}-${t.key}`} role="tab" aria-selected={tab === i} aria-controls={`${id}-panel`} tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)} className={`min-h-11 text-sm font-semibold ${tab === i ? "text-ink" : "text-muted"}`}>
              {t.label}
            </button>
          ))}
        </div>
        <span aria-hidden="true" className="absolute bottom-0 left-0 h-0.5 w-1/3 rounded-full bg-accent transition-transform duration-200 ease-out motion-reduce:transition-none" style={{ transform: `translateX(${tab * 100}%)` }} />
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${TABS[tab].key}`} className="min-h-66 pt-4">
        {TABS[tab].key === "exams" ? (
          <Exams />
        ) : (
          <LoadState loading={!data} error={error} onRetry={reload}>
            {/* While the other period loads, the old chart stays, dimmed */}
            <div className={data?.length === days ? "" : "opacity-50"}>
              {data && <Charts key={tab} rows={data} study={TABS[tab].key === "study"} studyGoal={studyGoal} />}
            </div>
          </LoadState>
        )}
      </div>
    </Card>
  );
}

// The last 10 exams, oldest first, in percent, because not every exam has the same full marks
function Exams() {
  const { data, error, reload } = useApi("/student/results/");
  const exams = data?.slice(0, 10).reverse() ?? [];
  return (
    <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
      {exams.length === 0 ? (
        <EmptyState icon="clipboard" text="Your exam marks will appear here after your first online exam." action={{ href: "/student/exams", label: "See exams" }} />
      ) : (
        <BarChart
          label={`Exam marks, last ${exams.length} ${exams.length === 1 ? "exam" : "exams"}`}
          series={MARKS}
          unit="%"
          target={{ label: "Full marks", value: 100 }}
          data={exams.map((e) => {
            const day = formatDay(dhakaClock(new Date(e.startAt).getTime()).date);
            const percent = Math.round((100 * e.score) / e.totalMarks);
            return { label: `${e.title}, ${day}`, tick: day, values: [percent], text: `${e.title}: ${e.score} of ${e.totalMarks}` };
          })}
        />
      )}
    </LoadState>
  );
}

function Charts({ rows, study, studyGoal }) {
  const base = (d) => ({ label: formatDay(d.date), tick: rows.length > 7 ? formatDay(d.date) : weekdayShort(d.date) });
  const total = (key) => rows.reduce((sum, d) => sum + d[key], 0);

  if (study) {
    if (!total("studyMinutes")) return <EmptyState icon="clock" text="Your study minutes will grow here, day by day. Even 10 minutes is a good start." />;
    return (
      <BarChart
        label={`Study time, last ${rows.length} days: ${total("studyMinutes")} minutes in total. Daily goal ${studyGoal} minutes`}
        series={STUDY}
        unit="min"
        target={{ label: "Goal", value: studyGoal }}
        data={rows.map(({ focusMinutes = 0, ...d }) => ({ // 0: the site can be newer than the API for a few minutes
          ...base(d),
          values: [d.studyMinutes - focusMinutes, focusMinutes],
          text: focusMinutes ? `${formatDay(d.date)}: ${d.studyMinutes} min, ${focusMinutes} with the focus timer` : `${formatDay(d.date)}: ${d.studyMinutes} min`,
        }))}
      />
    );
  }
  const answered = total("questionsAnswered");
  if (!answered) {
    return <EmptyState icon="pencil" text="Answer your first 10 practice questions to see your progress here." action={{ href: "/student/practice", label: "Go to Practice" }} />;
  }
  return (
    <BarChart
      label={`Questions, last ${rows.length} days: ${answered} answered, ${total("questionsCorrect")} correct`}
      series={ANSWERS}
      data={rows.map((d) => ({ ...base(d), values: [d.questionsCorrect, d.questionsAnswered - d.questionsCorrect] }))}
    />
  );
}
