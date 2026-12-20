"use client";
import { CountUp, HiddenTable, useDrawOnce } from "./Chart";

const SIZE = 116;
const WIDTH = 10;
const R = (SIZE - WIDTH) / 2;

// One number against its goal, the value in the middle.  <RingProgress label="Study time" value={25} max={60} unit="min" color="var(--metric-study)" />
// columns = the names of the two numbers in the table for screen readers
export default function RingProgress({ label, value, max, unit = "", color, columns = ["Today", "Goal"] }) {
  const part = max > 0 ? Math.min(value / max, 1) : 0;
  const circle = { cx: SIZE / 2, cy: SIZE / 2, r: R, fill: "none", stroke: color, strokeWidth: WIDTH };
  return (
    <div className="relative" style={{ width: SIZE, height: SIZE }} {...useDrawOnce()}>
      <svg role="img" aria-label={`${label}: ${value} of ${max} ${unit}`.trim()} viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} className="-rotate-90">
        <circle {...circle} opacity="0.18" />
        {part > 0 && <circle {...circle} className="ring-value" pathLength="100" strokeLinecap="round" strokeDashoffset={100 * (1 - part)} />}
      </svg>
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-2xl font-bold"><CountUp value={value} /></span>
        <span className="mt-1 text-xs text-muted">/ {max} {unit}</span>
      </div>
      <HiddenTable caption={label} columns={["", ...columns]} rows={[[label, `${value} ${unit}`, `${max} ${unit}`]]} />
    </div>
  );
}
