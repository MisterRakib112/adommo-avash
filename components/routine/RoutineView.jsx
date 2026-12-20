"use client";
import { useState } from "react";
import { Tabs, Badge } from "@/components/ui";
import SessionCard from "@/components/routine/SessionCard";
import { DAYS, todayKey, nowMinutes, toMinutes, byStartTime } from "@/lib/time";

// Shows a list of class sessions as a Daily view and a Weekly view.
// Used by app/student/routine/page.jsx and app/teacher/routine/page.jsx.
export default function RoutineView({ sessions, viewer }) {
  return (
    <Tabs
      tabs={[
        { key: "daily", label: "Daily", content: <DailyView sessions={sessions} viewer={viewer} /> },
        { key: "weekly", label: "Weekly", content: <WeeklyView sessions={sessions} viewer={viewer} /> },
      ]}
    />
  );
}

// For today's classes: which ones are finished, running now, or next?
function statusOf(session, list) {
  const now = nowMinutes();
  if (toMinutes(session.endTime) <= now) return "done";
  if (toMinutes(session.startTime) <= now) return "now";
  const firstUpcoming = list.find((c) => toMinutes(c.startTime) > now);
  return firstUpcoming?.id === session.id ? "next" : undefined;
}

function DailyView({ sessions, viewer }) {
  const today = todayKey(); // null on Friday
  const [day, setDay] = useState(today ?? "sat");
  const list = sessions.filter((c) => c.day === day).sort(byStartTime);
  const dayLabel = DAYS.find((d) => d.key === day).label;

  return (
    <div className="space-y-4">
      {today === null && (
        <p className="rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning">
          Today is Friday, so there are no classes. Showing Saturday.
        </p>
      )}

      {/* Day picker */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {DAYS.map((d) => (
          <button
            key={d.key}
            onClick={() => setDay(d.key)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium press ${
              day === d.key ? "bg-accent text-white in-data-[theme=dark]:bg-purple" : "bg-surface text-muted ring-1 ring-line hover:bg-surface-2"
            }`}
          >
            {d.short}
            {d.key === today && " (today)"}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <h2 className="text-lg font-semibold">{dayLabel}</h2>
        {day === today && <Badge color="blue">Today</Badge>}
        <span className="text-sm text-muted">
          · {list.length} {list.length === 1 ? "class" : "classes"}
        </span>
      </div>

      {list.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line-strong bg-surface p-8 text-center text-sm text-muted">
          No classes on {dayLabel}.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {list.map((c) => (
            <SessionCard
              key={c.id}
              session={c}
              viewer={viewer}
              status={day === today ? statusOf(c, list) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function WeeklyView({ sessions, viewer }) {
  const today = todayKey();

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
      {DAYS.map((d) => {
        const list = sessions.filter((c) => c.day === d.key).sort(byStartTime);
        return (
          <div
            key={d.key}
            className={`rounded-xl border p-3 ${
              d.key === today ? "border-accent/40 bg-accent/10" : "border-line bg-surface-2"
            }`}
          >
            <p className="mb-2 text-sm font-semibold text-ink">
              {d.label} {d.key === today && <Badge color="blue">Today</Badge>}
            </p>
            <div className="space-y-2">
              {list.length === 0 && <p className="text-xs text-muted">No classes</p>}
              {list.map((c) => (
                <SessionCard key={c.id} session={c} viewer={viewer} compact />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
