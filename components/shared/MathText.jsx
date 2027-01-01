import katex from "katex";
import "katex/dist/katex.min.css";

// Shows text with math. Math goes between dollar signs:
//   "Find $x^2 + \frac{1}{2}$"   -> inline math
//   "$$\int_0^1 2x\,dx$$"        -> math on its own line
//   "![A circle](/question-figures/ssc-higher-math/49.png)" -> a figure from public/question-figures
// Normal text is shown as plain React text. Only KaTeX's own output is inserted as HTML,
// and KaTeX escapes what it renders, so a question cannot inject a script.
export default function MathText({ text, className = "" }) {
  return (
    <span className={className}>
      {splitMath(text ?? "").map((part, i) =>
        part.math ? (
          <span
            key={i}
            dangerouslySetInnerHTML={{
              __html: katex.renderToString(part.value, { throwOnError: false, displayMode: part.display }),
            }}
          />
        ) : part.figure ? (
          // The files have twice the pixels they are shown at. The white box is for the dark student pages.
          // eslint-disable-next-line @next/next/no-img-element -- next/image needs the size, which the text does not have
          <img key={i} srcSet={`${part.figure} 2x`} alt={part.value} loading="lazy"
            className="inline-block max-w-full rounded-md bg-white p-1 align-middle" />
        ) : (
          <span key={i} className="whitespace-pre-wrap">{part.value}</span>
        )
      )}
    </span>
  );
}

// "a $x$ b" -> [{ value: "a " }, { value: "x", math: true }, { value: " b" }]
function splitMath(text) {
  return text
    .split(/(\$\$[^$]+\$\$|\$[^$]+\$|!\[[^\]]*\]\(\/question-figures\/[\w/-]+\.png\))/g)
    .filter(Boolean)
    .map((piece) => {
      if (piece.startsWith("$$") && piece.endsWith("$$") && piece.length > 4) {
        return { value: piece.slice(2, -2), math: true, display: true };
      }
      if (piece.startsWith("$") && piece.endsWith("$") && piece.length > 2) {
        return { value: piece.slice(1, -1), math: true, display: false };
      }
      // Only our own files: students write in this format too (doubts), and must not load pictures from other sites
      const figure = piece.match(/^!\[([^\]]*)\]\((\/question-figures\/[\w/-]+\.png)\)$/);
      return figure ? { value: figure[1], figure: figure[2] } : { value: piece };
    });
}
