// FAKE question bank. Each object is one QUESTION from the ERD.
// MCQ: `options` are the MCQ_OPTION rows (exactly one isCorrect).
// CQ (creative question): a stem + parts (a) knowledge 1, (b) comprehension 2,
// (c) application 3, (d) higher ability 4 = 10 marks.

export const DIFFICULTIES = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

export const CQ_PARTS = [
  { label: "a", name: "Knowledge", marks: 1 },
  { label: "b", name: "Comprehension", marks: 2 },
  { label: "c", name: "Application", marks: 3 },
  { label: "d", name: "Higher ability", marks: 4 },
];

const mcq = (id, subject, chapter, difficulty, createdBy, text, options, correct, explanation = "") => ({
  id, type: "mcq", subject, chapter, difficulty, createdBy, text, explanation,
  createdAt: "2026-12-01T10:00:00",
  options: options.map((t, i) => ({ id: "abcd"[i], text: t, isCorrect: i === correct })),
});

const cq = (id, subject, chapter, difficulty, createdBy, text, partTexts) => ({
  id, type: "cq", subject, chapter, difficulty, createdBy, text,
  createdAt: "2026-12-01T10:00:00",
  parts: CQ_PARTS.map((p, i) => ({ label: p.label, marks: p.marks, text: partTexts[i] })),
});

export const INITIAL_QUESTIONS = [
  mcq(1, "Physics", "Vector", "easy", 2,
    "If $\\vec{A} = 3\\hat{i} + 4\\hat{j}$, what is $|\\vec{A}|$?",
    ["5", "7", "1", "12"], 0, "$|\\vec{A}| = \\sqrt{3^2 + 4^2} = 5$"),
  mcq(2, "Physics", "Newtonian Mechanics", "medium", 2,
    "A 2 kg body moves with an acceleration of $3\\,\\text{m/s}^2$. The net force on it is:",
    ["6 N", "1.5 N", "5 N", "0.67 N"], 0, "$F = ma = 2 \\times 3 = 6$ N"),
  mcq(3, "Higher Math", "Differentiation", "medium", 4,
    "$\\dfrac{d}{dx}\\left(x^3\\right) = ?$",
    ["$3x^2$", "$x^2$", "$3x$", "$\\frac{x^4}{4}$"], 0),
  mcq(4, "Higher Math", "Integration", "hard", 4,
    "Find the value of $\\displaystyle\\int_0^1 2x\\,dx$.",
    ["1", "2", "0", "$\\frac{1}{2}$"], 0, "$[x^2]_0^1 = 1$"),
  mcq(5, "ICT", "Number System", "easy", 2,
    "The binary form of the decimal number 10 is:",
    ["1010", "1100", "1001", "0110"], 0),
  mcq(6, "ICT", "Programming Language", "medium", 2,
    "Which symbol ends a statement in C?",
    [";", ":", ".", ","], 0),
  mcq(7, "Chemistry", "Periodic Properties", "easy", 5,
    "Which element has the highest electronegativity?",
    ["Fluorine", "Oxygen", "Chlorine", "Nitrogen"], 0),
  mcq(8, "ICT", "Number System", "medium", 2,
    "$(1F)_{16}$ in decimal is:",
    ["31", "15", "32", "16"], 0, "$1 \\times 16 + 15 = 31$"),
  cq(9, "Physics", "Newtonian Mechanics", "medium", 2,
    "A car of mass 1000 kg starts from rest and reaches $20\\,\\text{m/s}$ in 10 s on a straight road.",
    [
      "What is inertia?",
      "Why do passengers lean forward when a moving bus stops suddenly? Explain.",
      "Find the force acting on the car.",
      "If a friction force of 500 N acts on the car, will the same engine force give the same speed after 10 s? Analyse mathematically.",
    ]),
  cq(10, "ICT", "Number System", "easy", 2,
    "Rafi's roll number is 45 and Nila's roll number is 29.",
    [
      "What is a number system?",
      "Why do computers use the binary number system? Explain.",
      "Convert Rafi's roll number to binary and hexadecimal.",
      "Add the two roll numbers in binary and check the result in decimal.",
    ]),
];
