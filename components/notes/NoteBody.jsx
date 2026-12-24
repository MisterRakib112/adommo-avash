import MathText from "@/components/MathText";

const boxes = [
  [/^Example/, "rounded-2xl border-l-4 border-success bg-success/8 p-4 sm:p-5"],
  [/formulas|reactions/i, "rounded-2xl border border-line bg-canvas/50 p-4 sm:p-5"],
];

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
  return text.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <MathText key={i} text={readable(part)} />));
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

// One chapter from lib/parseNotes.js. A server component, so KaTeX itself never reaches the browser.
export default function NoteBody({ intro, sections }) {
  return (
    // The margin keeps tall fractions apart when a formula wraps onto the next line
    <div className="[&_.katex-base]:my-1">
      <p className="mt-4 text-lg leading-relaxed text-pretty text-muted"><Rich text={intro} /></p>
      {sections.map(({ heading, points, lines }) => (
        <section key={heading} className={`mt-8 overflow-x-auto overflow-y-hidden ${boxes.find(([name]) => name.test(heading))?.[1] ?? ""}`}>
          <h2 className="mb-4 text-xl font-bold">{heading}</h2>
          {points ? (
            <ul className="list-disc space-y-3 pl-5 leading-relaxed text-ink/85 marker:text-accent">
              {lines.map((line) => <li key={line}><Rich text={line} /></li>)}
            </ul>
          ) : (
            <div className="space-y-2 leading-relaxed text-ink/85">
              {lines.map((line) =>
                line.startsWith("```") ? (
                  <pre key={line} className="overflow-x-auto rounded-xl border border-line bg-canvas/70 p-4 text-sm text-ink"><code>{line.slice(3, -3).trim()}</code></pre>
                ) : (
                  <p key={line}><Rich text={line} /></p>
                ),
              )}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
