"use client";
import { Axes, Chart, dayPoints, Legend, plot, Target } from "./Chart";

const HEIGHT = 220;

// One line per series. The same props as BarChart.
export default function LineChart({ label, data, series, unit = "", target }) {
  const draw = (width) => {
    const p = plot(width, HEIGHT, Math.max(target?.value ?? 0, ...data.flatMap((d) => d.values)), data.length);
    const dots = data.length <= 10 ? data.map((_, i) => i) : [data.length - 1];
    return {
      height: HEIGHT,
      points: dayPoints(p, data, series, unit, (d) => Math.max(...d.values)),
      marks: (
        <>
          <Axes p={p} data={data} />
          {target && <Target p={p} target={target} />}
          {series.map((s, n) => (
            <g key={s.name}>
              <polyline className="chart-line" pathLength="100" points={data.map((d, i) => `${p.x(i)},${p.y(d.values[n])}`).join(" ")} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {dots.map((i) => <circle key={i} className="chart-fade" cx={p.x(i)} cy={p.y(data[i].values[n])} r="4" fill={s.color} stroke="var(--surface)" strokeWidth="2" />)}
            </g>
          ))}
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
