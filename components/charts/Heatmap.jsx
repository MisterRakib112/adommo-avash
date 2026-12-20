"use client";
import { formatDay } from "@/lib/time";
import { Chart } from "./Chart";

const GAP = 3;
const LEFT = 30;
const TOP = 18;
const SHADES = [0, 0.25, 0.45, 0.7, 1]; // opacity of the study colour for level 1 to 4
const month = (d) => formatDay(d.date).split(" ")[1];

const fill = (level) => (level ? { fill: "var(--metric-study)", fillOpacity: SHADES[level] } : { fill: "var(--surface-2)" });

// Weeks side by side, Saturday at the top. days = [{ date, level: 0-4, minutes }], the first one a Saturday.
export default function Heatmap({ label, days }) {
  const weeks = Math.ceil(days.length / 7);
  const draw = (width) => {
    const size = Math.min(30, (width - LEFT) / weeks - GAP);
    const at = (i) => ({ x: LEFT + Math.floor(i / 7) * (size + GAP), y: TOP + (i % 7) * (size + GAP) });
    const months = Array.from({ length: weeks }, (_, w) => month(days[w * 7]));
    return {
      height: TOP + 7 * (size + GAP),
      points: days.map((d, i) => {
        const { x, y } = at(i);
        return { x, y, w: size, h: size, tipX: x + size / 2, tipY: y, text: `${formatDay(d.date)}: ${d.minutes} min` };
      }),
      marks: (
        <>
          <g fontSize="11" fill="var(--muted)">
            {/* The first month is left out when the next one starts right after it, so they never touch */}
            {months.map((m, w) => (w === 0 ? months[2] === m : months[w - 1] !== m) && <text key={w} x={at(w * 7).x} y="11">{m}</text>)}
            {["Sat", "Mon", "Wed", "Fri"].map((d, i) => <text key={d} x="0" y={at(i * 2).y + size / 2} dy="0.35em">{d}</text>)}
          </g>
          <g className="chart-fade">
            {days.map((d, i) => <rect key={d.date} {...at(i)} width={size} height={size} rx="4" {...fill(d.level)} />)}
          </g>
        </>
      ),
    };
  };
  return (
    <>
      <Chart label={label} minHeight={200} perColumn={7} draw={draw} columns={["Day", "Minutes"]} rows={days.map((d) => [formatDay(d.date), d.minutes])} />
      <div aria-hidden="true" className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted">
        Less
        <svg width="78" height="14">{SHADES.map((_, level) => <rect key={level} x={level * 16} width="14" height="14" rx="3" {...fill(level)} />)}</svg>
        More
      </div>
    </>
  );
}
