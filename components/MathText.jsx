"use client";
import katex from "katex";
import "katex/dist/katex.min.css";

// Shows text with math. Math goes between dollar signs:
//   "Find $x^2 + \frac{1}{2}$"   -> inline math
//   "$$\int_0^1 2x\,dx$$"        -> math on its own line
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
    .split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g)
    .filter(Boolean)
    .map((piece) => {
      if (piece.startsWith("$$") && piece.endsWith("$$") && piece.length > 4) {
        return { value: piece.slice(2, -2), math: true, display: true };
      }
      if (piece.startsWith("$") && piece.endsWith("$") && piece.length > 2) {
        return { value: piece.slice(1, -1), math: true, display: false };
      }
      return { value: piece };
    });
}
