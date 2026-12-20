"use client";
import { Axes, Chart, dayPoints, Legend, plot, Target } from "./Chart";

const HEIGHT = 220;
const sum = (values) => values.reduce((a, b) => a + b, 0);

// A bar with a rounded top and a flat bottom
function bar(x, y, w, h, r) {
  r = Math.min(r, w / 2, h);
  return `M${x} ${y + h}V${y + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y + h}Z`;
}

// One bar per day; more than one series is stacked, the first at the bottom.
// label = one sentence for screen readers, unit = "min", target = { label: "Goal", value: 60 }
export default function BarChart({ label, data, series, unit = "", target }) {
  const draw = (width) => {
    const p = plot(width, HEIGHT, Math.max(target?.value ?? 0, ...data.map((d) => sum(d.values))), data.length);
    const w = Math.min(24, p.slot * 0.64);
    return {
      height: HEIGHT,
      points: dayPoints(p, data, series, unit, (d) => sum(d.values)),
      marks: (
        <>
          <Axes p={p} data={data} />
          <g className="chart-bars">
            {data.map((d, i) => {
              const last = d.values.findLastIndex((v) => v > 0);
              return d.values.map((v, s) => {
                if (v <= 0) return null;
                const base = sum(d.values.slice(0, s));
                const h = p.y(base) - p.y(base + v);
                const gap = s < last && h > 3 ? 2 : 0; // a thin gap between stacked parts
                return <path key={`${i}-${s}`} d={bar(p.x(i) - w / 2, p.y(base + v) + gap, w, h - gap, s === last ? 4 : 0)} fill={series[s].color} />;
              });
            })}
          </g>
          {target && <Target p={p} target={target} />}
        </>
      ),
    };
  };
  return (
    <>
      <Legend series={series} target={target} unit={unit} />
      <Chart label={label} minHeight={HEIGHT} draw={draw} columns={["Day", ...series.map((s) => (unit ? `${s.name} (${unit})` : s.name))]} rows={data.map((d) => [d.label, ...d.values])} />
    </>
  );
}
