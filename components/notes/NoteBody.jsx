import Link from "next/link";
import MathText from "@/components/shared/MathText";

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
  ["solution", /^> /],
  ["callout", /^(উত্তর|সূত্র|পরীক্ষা|বাড়তি|দ্রুত পথ|সাবধান|কেন ভাগ\?): /],
  ["problems", /^([০-৯]+(\.[০-৯]+)?|A|ক)\. |^\((i|a)\) .+ \| /],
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

const tones = { সাবধান: "border-danger bg-danger/8", সূত্র: "border-accent bg-accent/8" };

function Picture({ line }) {
  const [svg, caption] = line.split("</svg>");
  return (
    <figure className="max-w-full">
      {/* Safe as HTML: it comes from our own files in content/notes, never from a visitor */}
      <div className="overflow-x-auto [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: `${svg}</svg>` }} />
      {caption && <figcaption className="mt-2 text-center text-sm text-muted"><Rich text={caption.trim()} /></figcaption>}
    </figure>
  );
}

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
      {lines.map((line, i) => <Picture key={i} line={line} />)}
    </div>
  ),
  solution: ({ lines }) => (
    <details className="rounded-xl border border-line bg-canvas/50 not-last:mb-6">
      <summary className="cursor-pointer px-4 py-2.5 font-semibold text-accent">সমাধান</summary>
      <div className="px-4 pb-4"><Lines lines={lines.map((line) => line.slice(2))} /></div>
    </details>
  ),
  callout: ({ lines }) => lines.map((line, i) => {
    const [label] = line.split(": ", 1);
    return (
      <div key={i} className={`max-w-full overflow-x-auto rounded-xl border-l-4 px-4 py-2.5 ${label === "উত্তর" ? "w-fit" : ""} ${tones[label] ?? "border-success bg-success/8"}`}>
        {line.slice(label.length + 2).split(" | ").map((text, j) => (
          <p key={j}>{j === 0 && <strong className="mr-3 font-semibold text-ink">{label}</strong>}<Rich text={text} /></p>
        ))}
      </div>
    );
  }),
  problems: ({ lines, linked }) => lines.map((line, i) => {
    if (/^[Aক(]/.test(line)) {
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
    <div className="overflow-x-auto rounded-xl border border-line [&_td_svg]:mx-0 [&_td_svg]:max-w-none">
      <table className={`w-full ${stacks ? "max-sm:block" : ""}`}>
        <thead className={`border-b border-line bg-surface-2/60 text-ink ${stacks ? "max-sm:block" : ""}`}>
          <tr className={row}>{head.map((text, i) => <th key={i} scope="col" className={`font-semibold ${cell}`}><Rich text={text} /></th>)}</tr>
        </thead>
        <tbody className={stacks ? "max-sm:block" : ""}>
          {rows.map((texts, i) => (
            <tr key={i} className={row}>{texts.map((text, j) => <td key={j} className={cell}>{text.startsWith("<svg ") ? <Picture line={text} /> : <Rich text={text} />}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Five lines for each question: the question, its options, a hint, the answer and why.
// A right choice shows the last two and a wrong one the hint, with CSS alone.
function Quiz({ lines }) {
  return group(lines, (line) => /^[০-৯]+\. /.test(line)).map(([question, options, hint, answer, why]) => {
    const [number] = question.split(". ", 1);
    const right = answer.match(/\((.)\)/)[1];
    return (
      <fieldset key={number} className="group border-line py-5 not-last:border-b">
        <legend className="float-left mb-3 flex w-full gap-3">
          <span className="min-w-8 shrink-0 text-right font-semibold text-accent">{number}.</span>
          <span className="min-w-0"><Rich text={question.slice(number.length + 2)} /></span>
        </legend>
        <div className="clear-both grid gap-2 sm:grid-cols-2">
          {options.split(" | ").map((option) => (
            <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-2 hover:bg-ink/6 has-checked:border-danger has-checked:bg-danger/8 has-[[data-right]:checked]:border-success has-[[data-right]:checked]:bg-success/8">
              <input type="radio" name={`প্রশ্ন-${number}`} data-right={option[0] === right || undefined} className="shrink-0 accent-accent" />
              <span className="min-w-0"><Rich text={option} /></span>
            </label>
          ))}
        </div>
        <div role="status" className="mt-3">
          <p className="hidden rounded-xl border-l-4 border-danger bg-danger/8 px-4 py-2.5 group-has-[:checked:not([data-right])]:block"><strong className="font-semibold text-ink">মেলেনি।</strong> <Rich text={hint} /></p>
          <div className="hidden rounded-xl border-l-4 border-success bg-success/8 px-4 py-2.5 group-has-[[data-right]:checked]:block">
            <p><strong className="font-semibold text-ink">সঠিক।</strong> <Rich text={answer} /></p>
            <p><Rich text={why} /></p>
          </div>
        </div>
      </fieldset>
    );
  });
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

// One chapter, one part of a long chapter, or one type, from lib/parseNotes.js.
// A server component, so KaTeX itself never reaches the browser. `children` go under the introduction.
export default function NoteBody({ intro, sections, children }) {
  return (
    // The margin keeps tall fractions apart when a formula wraps onto the next line
    <div className="[&_.katex-base]:my-1">
      <p className="mt-4 text-lg leading-relaxed text-pretty text-muted"><Rich text={intro} /></p>
      {children}
      {sections.map(({ heading, lines }) => (
        <section key={heading} className={`mt-8 overflow-x-auto overflow-y-hidden ${boxFor(heading) || "pb-1"}`}>
          <h2 className="mb-4 text-xl font-bold">{heading}</h2>
          {heading.startsWith("কুইজ") ? <Quiz lines={lines} /> : group(lines, (line) => line.startsWith("### ")).map((part, i) => {
            if (!part[0].startsWith("### ")) return <Lines key={i} lines={part} linked={heading.startsWith("এই টাইপের ম্যাথ")} />;
            const [title, ...body] = [part[0].slice(4), ...part.slice(1)];
            return (
              <div key={i} className={`mt-6 overflow-x-auto overflow-y-hidden ${boxFor(title) || "pb-1"}`}>
                <h3 className="mb-3 font-bold"><Rich text={title} /></h3>
                <Lines lines={body} />
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
