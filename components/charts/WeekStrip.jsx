"use client";
import { formatDay, weekdayShort } from "@/lib/time";
import { Chart } from "./Chart";

const R = 14;
const Y = 18;
const TEXT = { met: "goal met", partial: "a good start", none: "nothing logged", future: "coming up", off: "day off" };

function Mark({ x, status }) {
  const circle = { cx: x, cy: Y, r: R };
  if (status === "met") {
    return (
      <>
        <circle {...circle} fill="var(--metric-correct)" />
        <path d={`M${x - 5.5} ${Y + 0.5}l4 4 7-8`} fill="none" stroke="var(--canvas)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  }
  if (status === "off") return <circle cx={x} cy={Y} r="5" fill="var(--line-strong)" />;
  return (
    <>
      <circle {...circle} fill="var(--surface-2)" stroke={status === "partial" ? "var(--metric-correct)" : "var(--line-strong)"} strokeWidth="1.5" strokeDasharray={status === "future" ? "3 3" : undefined} />
      {/* Half full: some study, goal not reached */}
      {status === "partial" && <path d={`M${x - 9} ${Y}a9 9 0 0 0 18 0Z`} fill="var(--metric-correct)" />}
      {status === "none" && <path d={`M${x - 4} ${Y}h8`} stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" />}
    </>
  );
}

// The week as a track: one stop per day, joined by a line that turns green between two met days.
// days = [{ date, status: "met" | "partial" | "none" | "future" | "off" }], today = "2026-12-15"
export default function WeekStrip({ label, days, today }) {
  const draw = (width) => {
    const slot = width / days.length;
    const x = (i) => slot * (i + 0.5);
    return {
      height: 58,
      points: days.map((d, i) => ({
        x: slot * i, y: 0, w: slot, h: 58, tipX: x(i), tipY: 2, text: `${weekdayShort(d.date)} ${formatDay(d.date)}: ${TEXT[d.status]}`,
      })),
      marks: (
        <>
          <g strokeWidth="3" className="chart-fade">
            {days.slice(1).map((d, i) => (
              <line key={d.date} x1={x(i)} x2={x(i + 1)} y1={Y} y2={Y} stroke={d.status === "met" && days[i].status === "met" ? "var(--metric-correct)" : "var(--line)"} />
            ))}
          </g>
          {days.map((d, i) => (
            <g key={d.date}>
              <Mark x={x(i)} status={d.status} />
              <text x={x(i)} y="52" textAnchor="middle" fontSize="11" fontWeight={d.date === today ? 700 : 500} fill={d.date === today ? "var(--ink)" : "var(--muted)"}>
                {d.date === today ? "Today" : weekdayShort(d.date)}
              </text>
            </g>
          ))}
        </>
      ),
    };
  };
  return <Chart label={label} minHeight={58} draw={draw} columns={["Day", "Status"]} rows={days.map((d) => [`${weekdayShort(d.date)} ${formatDay(d.date)}`, TEXT[d.status]])} />;
}
