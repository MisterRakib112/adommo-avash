import Link from "next/link";
import MathText from "@/components/MathText";

const boxes = [
  [/^Example/, "rounded-2xl border-l-4 border-success bg-success/8 p-4 sm:p-5"],
  [/^উদাহরণ/, "rounded-2xl border-l-4 border-success bg-success/8 p-4 sm:p-5"],
  [/^যেখানে ভুল/, "rounded-2xl border-l-4 border-danger bg-danger/8 p-4 sm:p-5"],
  [/formulas|reactions|^সূত্র|^মনে রাখার টেবিল/i, "rounded-2xl border border-line bg-canvas/50 p-4 sm:p-5"],
];
const boxFor = (heading) => boxes.find(([name]) => name.test(heading))?.[1] ?? "";

// `code` first, because nothing inside it is bold, italic or maths
function Rich({ text }) {
  return text.split(/`([^`]+)`/).map((part, i) =>
    i % 2 ? <code key={i} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[0.9em] wrap-anywhere text-ink">{part}</code> : <Bold key={i} text={part} />,
  );
}

// Then **bold**, with *italic* inside and around it. (?!\*) keeps ***both*** together.
function Bold({ text }) {
  return text.split(/\*\*(.+?)\*\*(?!\*)/).map((part, i) =>
    i % 2 ? <strong key={i} className="font-semibold text-ink"><Italic text={part} /></strong> : <Italic key={i} text={part} />,
  );
}

function Italic({ text }) {
  return text.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <Links key={i} text={part} />));
}

// [link text](/page#place). The split gives: text, link text, address, text, …
function Links({ text }) {
  return text.split(/\[([^\]]+)\]\((\/[^)]+)\)/).map((part, i, all) => {
    if (i % 3 === 2) return null;
    if (i % 3 === 0) return <MathText key={i} text={readable(part)} />;
    return <Link key={i} href={all[i + 1]} className="font-semibold text-accent underline-offset-4 hover:underline">{part}</Link>;
  });
}

// Two KaTeX defaults that are hard to read on a phone:
// fractions inside a line are tiny (those in a power stay small), and \mathrm{2H_2 + O_2 \rightarrow 2H_2O}
// never wraps, so it is split at each + and arrow, where KaTeX may start a new line.
const readable = (text) =>
  text
    .replace(/(?<!\^\{)\\frac/g, "\\dfrac")
    .replace(/\\mathrm\{(?:[^{}]|\{[^{}]*\})*\}/g, (group) =>
      group.replace(/ (\+|\\rightarrow|\\rightleftharpoons) /g, "} $1 \\mathrm{"),
    );

// What a line is, from how it starts. The format is in lib/parseNotes.js.
const kinds = [
  ["program", /^```/],
  ["points", /^- /],
  ["table", /^\| /],
  ["figures", /^<svg /],
  ["problems", /^([০-৯]+|A)\. /],
];
const kindOf = (line) => kinds.find(([, start]) => start.test(line))?.[0] ?? "text";

// [a, b, c] -> [[a, b], [c]] when c is where a new group begins
const group = (items, begins) =>
  items.reduce((all, item, i) => {
    if (i && !begins(item, items[i - 1])) all.at(-1).push(item);
    else all.push([item]);
    return all;
  }, []);

const cells = (row) => row.slice(2, -2).split(" | ");

// Lines of the same kind that follow each other: one list, one table, one row of pictures
const blocks = {
  program: ({ lines }) => lines.map((line, i) => (
    <pre key={i} className="overflow-x-auto rounded-xl border border-line bg-canvas/70 p-4 text-sm text-ink"><code>{line.slice(3, -3).trim()}</code></pre>
  )),
  points: ({ lines }) => (
    <ul className="list-disc space-y-3 pl-5 marker:text-accent">
      {lines.map((line, i) => <li key={i}><Rich text={line.slice(2)} /></li>)}
    </ul>
  ),
  text: ({ lines }) => lines.map((line, i) => <p key={i}><Rich text={line} /></p>),
  table: Table,
  figures: ({ lines }) => (
    <div className="flex flex-wrap items-end justify-center gap-x-10 gap-y-6 py-3">
      {lines.map((line, i) => {
        const [svg, caption] = line.split("</svg>");
        return (
          <figure key={i} className="max-w-full">
            {/* Safe as HTML: it comes from our own files in content/notes, never from a visitor */}
            <div className="overflow-x-auto [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: `${svg}</svg>` }} />
            {caption && <figcaption className="mt-2 text-center text-sm text-muted"><Rich text={caption.trim()} /></figcaption>}
          </figure>
        );
      })}
    </div>
  ),
  problems: ({ lines, linked }) => lines.map((line, i) => {
    if (line.startsWith("A. ")) {
      return (
        <ul key={i} className="grid gap-x-6 gap-y-1 pl-11 sm:grid-cols-2">
          {line.split(" | ").map((option) => <li key={option}><Rich text={option} /></li>)}
        </ul>
      );
    }
    const [number] = line.split(". ", 1);
    return (
      <p key={i} id={linked ? `ম্যাথ-${number}` : undefined} className="flex scroll-mt-24 gap-3 pt-1">
        <span className="min-w-8 shrink-0 text-right font-semibold text-accent">{number}.</span>
        <span className="min-w-0"><Rich text={line.slice(number.length + 2)} /></span>
      </p>
    );
  }),
};

// A three-column table that starts with a number (steps, the list of types) does not fit a phone,
// so there its last column moves under the middle one. Other tables scroll sideways.
function Table({ lines }) {
  const [head, ...rows] = lines.map(cells);
  const stacks = head.length === 3 && /^\[?[০-৯]+/.test(rows[0][0]);
  const row = `border-line not-last:border-b ${stacks ? "max-sm:grid max-sm:grid-cols-[2rem_1fr] max-sm:py-2" : ""}`;
  const cell = `px-3 py-2 text-left align-top ${stacks ? "max-sm:px-1 max-sm:py-0.5 max-sm:last:col-start-2 max-sm:last:text-muted" : ""}`;
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className={`w-full ${stacks ? "max-sm:block" : ""}`}>
        <thead className={`border-b border-line bg-surface-2/60 text-ink ${stacks ? "max-sm:block" : ""}`}>
          <tr className={row}>{head.map((text, i) => <th key={i} scope="col" className={`font-semibold ${cell}`}><Rich text={text} /></th>)}</tr>
        </thead>
        <tbody className={stacks ? "max-sm:block" : ""}>
          {rows.map((texts, i) => (
            <tr key={i} className={row}>{texts.map((text, j) => <td key={j} className={cell}><Rich text={text} /></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Lines({ lines, linked }) {
  return (
    <div className="space-y-2 leading-relaxed text-ink/85">
      {group(lines, (line, before) => kindOf(line) !== kindOf(before)).map((same, i) => {
        const Block = blocks[kindOf(same[0])];
        return <Block key={i} lines={same} linked={linked} />;
      })}
    </div>
  );
}

// One chapter, or one part of a long chapter, from lib/parseNotes.js.
// A server component, so KaTeX itself never reaches the browser. `children` go under the introduction.
export default function NoteBody({ intro, sections, children }) {
  return (
    // The margin keeps tall fractions apart when a formula wraps onto the next line
    <div className="[&_.katex-base]:my-1">
      <p className="mt-4 text-lg leading-relaxed text-pretty text-muted"><Rich text={intro} /></p>
      {children}
      {sections.map(({ heading, id, lines }) => (
        <section key={heading} id={id} className={`mt-8 scroll-mt-24 overflow-x-auto overflow-y-hidden ${id ? "border-t border-line pt-8" : ""} ${boxFor(heading)}`}>
          <h2 className="mb-4 text-xl font-bold">{heading}</h2>
          {group(lines, (line) => line.startsWith("### ")).map((part, i) => {
            if (!part[0].startsWith("### ")) return <Lines key={i} lines={part} />;
            const [title, ...body] = [part[0].slice(4), ...part.slice(1)];
            return (
              <div key={i} className={`mt-6 overflow-x-auto overflow-y-hidden ${boxFor(title) || "pb-1"}`}>
                <h3 className="mb-3 font-bold"><Rich text={title} /></h3>
                <Lines lines={body} linked={title === "এই টাইপের ম্যাথ"} />
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
