"use client";
import { useEffect, useRef, useState } from "react";

// The shared parts of the chart kit: measuring, axes, tooltips, keyboard and screen reader support.

// Spread on a chart's wrapper. [data-draw] plays the entrance (globals.css) once, then goes away,
// so coming back to a kept page does not play it again.
export function useDrawOnce() {
  const [drawn, setDrawn] = useState(false);
  return { "data-draw": drawn ? undefined : "", onAnimationEnd: () => setDrawn(true) };
}

// A number that counts up once. Screen readers get the plain number.
export function CountUp({ value }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="count-up" style={{ "--count": value }} />
    </>
  );
}

// The same values as a table, for screen readers only
export function HiddenTable({ caption, columns, rows }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>
          {rows.map(([head, ...cells], r) => (
            <tr key={r}><th scope="row">{head}</th>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// draw(width) returns { height, marks, points }: 1 SVG unit is 1 pixel, so text stays sharp on phones.
// points = [{ x, y, w, h, tipX, tipY, text }] are the hover / tap / focus areas.
// perColumn = how many points sit under each other (7 in the heatmap), for the arrow keys.
export function Chart({ label, columns, rows, draw, minHeight, perColumn = 1 }) {
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  const drawOnce = useDrawOnce();

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w) setWidth(w); // 0 = the page is hidden
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const { height, marks, points } = width ? draw(width) : { height: minHeight };

  return (
    <div ref={box} className="relative" style={{ minHeight: height }} {...drawOnce}>
      {width > 0 && (
        <>
          <svg role="img" aria-label={label} viewBox={`0 0 ${width} ${height}`} width="100%" height={height} className="block select-none">
            {marks}
          </svg>
          <Points label={label} points={points} width={width} perColumn={perColumn} />
        </>
      )}
      <HiddenTable caption={label} columns={columns} rows={rows} />
    </div>
  );
}

// Invisible buttons over the marks. One tab stop; the arrow keys move between points.
function Points({ label, points, width, perColumn }) {
  const root = useRef(null);
  const [active, setActive] = useState(null); // which point shows its tooltip
  const [tabStop, setTabStop] = useState(points.length - 1);
  const stop = Math.min(tabStop, points.length - 1);
  const tip = points[active];

  // Touch: a tap anywhere else closes the tooltip
  useEffect(() => {
    if (active === null) return;
    const onDown = (e) => !root.current?.contains(e.target) && setActive(null);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [active]);

  function onKeyDown(e) {
    if (e.key === "Escape") return setActive(null);
    const moves = {
      ArrowRight: perColumn, ArrowLeft: -perColumn,
      ...(perColumn > 1 && { ArrowDown: 1, ArrowUp: -1 }),
      Home: -stop, End: points.length - 1 - stop,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    root.current.children[Math.max(0, Math.min(points.length - 1, stop + moves[e.key]))]?.focus();
  }

  return (
    <>
      <div ref={root} role="group" aria-label={`${label}. Use the arrow keys to read each value.`} onKeyDown={onKeyDown}>
        {points.map((p, i) => (
          <button
            key={i}
            type="button"
            aria-label={p.text}
            tabIndex={i === stop ? 0 : -1}
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
            onFocus={() => { setTabStop(i); setActive(i); }}
            onBlur={() => setActive(null)}
            onClick={() => setActive(i)}
            className={`absolute cursor-default rounded-md ${active === i ? "bg-ink/8" : ""}`}
            style={{ left: p.x, top: p.y, width: p.w, height: p.h }}
          />
        ))}
      </div>
      {tip && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20 whitespace-nowrap rounded-lg border border-line-strong bg-surface-2 px-2.5 py-1.5 text-xs font-semibold text-ink shadow-card"
          // Shifted by its place in the chart, so it never sticks out at the left or right edge
          style={{ left: tip.tipX, top: tip.tipY - 8, transform: `translate(${(-100 * tip.tipX) / width}%, -100%)` }}
        >
          {tip.text}
        </div>
      )}
    </>
  );
}

// ---- Shared by BarChart and LineChart ----

// data = [{ label: "12 Dec", tick: "Sat", values: [18, 4] }], with an optional text for the tooltip   series = [{ name: "Correct", color: "var(--metric-correct)" }]
function pointText(row, series, unit) {
  if (row.text) return row.text;
  if (row.values.every((v) => v === 0)) return `${row.label}: nothing logged`;
  if (series.length === 1) return `${row.label}: ${row.values[0]} ${unit}`;
  return `${row.label}: ${row.values.map((v, i) => `${v} ${series[i].name.toLowerCase()}`).join(", ")}`;
}

// Plot area with a clean, whole-number scale starting at 0 (about 4 steps)
export function plot(width, height, max, count) {
  const raw = Math.max(max, 1) / 4;
  const size = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].find((m) => m * size >= raw) * size);
  const top = Math.max(1, Math.ceil(max / step)) * step;
  const left = 10 + String(top).length * 7;
  const slot = (width - left) / count;
  const floor = height - 24;
  const y = (v) => floor - (v / top) * (floor - 12);
  return { width, left, slot, floor, y, x: (i) => left + slot * (i + 0.5), ticks: Array.from({ length: top / step + 1 }, (_, i) => i * step) };
}

// Grid lines, their numbers and the day names that fit. In long charts the last name ends at the right edge.
export function Axes({ p, data }) {
  const long = data.length > 7;
  const every = Math.ceil((data[0].tick.length * 7 + (long ? 24 : 8)) / p.slot);
  const last = data.length - 1;
  return (
    <g fontSize="11" fill="var(--muted)" className="tabular-nums">
      {p.ticks.map((t) => (
        <g key={t}>
          <line x1={p.left} x2={p.width} y1={p.y(t)} y2={p.y(t)} stroke="var(--line)" />
          <text x={p.left - 6} y={p.y(t)} dy="0.35em" textAnchor="end">{t}</text>
        </g>
      ))}
      {data.map((d, i) => (last - i) % every === 0 && (
        <text key={i} x={long && i === last ? p.width : p.x(i)} y={p.floor + 17} textAnchor={long && i === last ? "end" : "middle"}>{d.tick}</text>
      ))}
    </g>
  );
}

// The dashed goal line; its name and number are in the legend, where no bar can cover them
const dashed = { stroke: "var(--ink)", strokeWidth: 1.5, strokeDasharray: "6 4" };
export const Target = ({ p, target }) => <line x1={p.left} x2={p.width} y1={p.y(target.value)} y2={p.y(target.value)} {...dashed} />;

// One full-height hover area per day
export const dayPoints = (p, data, series, unit, topOf) =>
  data.map((d, i) => ({ x: p.left + p.slot * i, y: 0, w: p.slot, h: p.floor, tipX: p.x(i), tipY: p.y(topOf(d)), text: pointText(d, series, unit) }));

export function Legend({ series, target, unit }) {
  if (series.length < 2 && !target) return null;
  return (
    <ul aria-hidden="true" className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {series.map((s) => (
        <li key={s.name} className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: s.color }} />{s.name}</li>
      ))}
      {target && <li className="flex items-center gap-1.5"><svg width="16" height="2"><line x2="16" y1="1" y2="1" {...dashed} /></svg>{target.label}: {target.value} {unit}</li>}
    </ul>
  );
}
