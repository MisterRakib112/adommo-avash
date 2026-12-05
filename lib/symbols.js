// Symbols for writing questions without typing any code.
//
// Each symbol is { label, insert, select? }
//   label:  what the button shows
//   insert: the text put into the field at the cursor
//   select: optional [start, end] inside `insert` to highlight after inserting,
//           so the teacher can type over a placeholder (e.g. the "a" in a fraction)
//
// Most symbols are plain Unicode characters (θ, ÷, ², √), so they need no "$" at all.
// The "Templates" group inserts KaTeX math between $ signs for things Unicode cannot draw well.
import { useEffect, useState } from "react";

const s = (label, insert = label, select) => ({ label, insert, ...(select ? { select } : {}) });

export const SYMBOL_GROUPS = [
  { name: "Basic", symbols: ["+", "−", "×", "÷", "±", "=", "≠", "≈", "<", ">", "≤", "≥", "∝", "%"].map((x) => s(x)) },
  { name: "Powers & roots", symbols: ["²", "³", "⁴", "ⁿ", "⁻¹", "₁", "₂", "₃", "√", "∛", "½", "⅓", "¼", "¾"].map((x) => s(x)) },
  { name: "Greek", symbols: ["θ", "α", "β", "γ", "δ", "Δ", "π", "λ", "μ", "σ", "φ", "ω", "Ω"].map((x) => s(x)) },
  {
    name: "Trigonometry",
    symbols: ["sinθ", "cosθ", "tanθ", "cotθ", "secθ", "cosecθ", "sin²θ", "cos²θ", "tan²θ", "sin⁻¹", "cos⁻¹", "tan⁻¹", "°"].map((x) => s(x)),
  },
  { name: "Geometry", symbols: ["°", "∠", "△", "⊥", "∥", "≅", "∼", "□", "○", "⌒"].map((x) => s(x)) },
  { name: "Sets & logic", symbols: ["∈", "∉", "⊂", "⊆", "∪", "∩", "∅", "∞", "∴", "∵", "→", "⇒", "⇔"].map((x) => s(x)) },
  {
    name: "Templates",
    symbols: [
      s("a⁄b fraction", "$\\frac{a}{b}$", [7, 8]),
      s("√x root", "$\\sqrt{x}$", [7, 8]),
      s("ⁿ√x nth root", "$\\sqrt[n]{x}$", [7, 8]),
      s("xⁿ power", "$x^{n}$", [4, 5]),
      s("xₙ subscript", "$x_{n}$", [4, 5]),
      s("log", "$\\log_{a} x$", [6, 7]),
      s("vector", "$\\vec{A}$", [6, 7]),
    ],
  },
];

// The quick bar a new user starts with (good for trigonometry and general math)
export const DEFAULT_QUICK = ["θ", "°", "÷", "×", "²", "³", "√", "π", "sinθ", "cosθ", "tanθ"].map((x) => s(x));
// the fraction template is useful enough to be in the default bar too
DEFAULT_QUICK.push(SYMBOL_GROUPS.find((g) => g.name === "Templates").symbols[0]);

// Each user keeps their own quick bar in the browser. Later: saved in the user's profile on the server.
const keyFor = (userId) => `avash_quick_symbols_${userId}`;

export function loadQuickSymbols(userId) {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(keyFor(userId));
      if (raw) return JSON.parse(raw);
    } catch {}
  }
  return DEFAULT_QUICK;
}

export function saveQuickSymbols(userId, list) {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(list));
  } catch {}
}

// React hook: the user's quick bar plus functions to change it
export function useQuickSymbols(userId) {
  const [quick, setQuick] = useState(() => loadQuickSymbols(userId));
  useEffect(() => saveQuickSymbols(userId, quick), [userId, quick]);

  const has = (sym) => quick.some((q) => q.insert === sym.insert);
  return {
    quick,
    has,
    toggle: (sym) => setQuick((list) => (list.some((q) => q.insert === sym.insert) ? list.filter((q) => q.insert !== sym.insert) : [...list, sym])),
    addCustom: (text) => setQuick((list) => (list.some((q) => q.insert === text) ? list : [...list, s(text)])),
    remove: (sym) => setQuick((list) => list.filter((q) => q.insert !== sym.insert)),
    reset: () => setQuick(DEFAULT_QUICK),
  };
}
