// Question bank structure and FAKE demo questions.
//
// Version: Bangla version or English version (two separate sets of questions,
//          because Bangla-medium and English-version students sit different papers)
// Section 1: level  -> SSC or HSC
// Section 2: type   -> MCQ or CQ
// Section 3: category (where the question comes from)
//   SSC: Board, School, Advanced & Important
//   HSC: Board, College, Varsity (admission)
// "All" is not a category. It is a view that shows every category together.
//
// Right now only SSC MCQ is switched on. The others have their place but show "Coming soon".

export const VERSIONS = [
  { value: "bn", label: "Bangla Version", short: "বাংলা" },
  { value: "en", label: "English Version", short: "English" },
];

export const LEVELS = [
  {
    value: "ssc",
    label: "SSC",
    enabled: true,
    categories: [
      { value: "board", label: "Board" },
      { value: "school", label: "School" },
      { value: "advanced", label: "Advanced & Important" },
    ],
  },
  {
    value: "hsc",
    label: "HSC",
    enabled: false,
    categories: [
      { value: "board", label: "Board" },
      { value: "college", label: "College" },
      { value: "varsity", label: "Varsity" },
    ],
  },
];

export const QUESTION_TYPES = [
  { value: "mcq", label: "MCQ", enabled: true },
  { value: "cq", label: "CQ", enabled: false },
];

// Subjects that can have questions at each level
export const LEVEL_SUBJECTS = {
  ssc: ["Physics", "Chemistry", "Biology", "Higher Math", "General Math", "ICT", "English"],
  hsc: ["Physics", "Chemistry", "Biology", "Higher Math", "ICT", "English"],
};

// The 9 general education boards of Bangladesh
export const BOARDS = ["Dhaka", "Rajshahi", "Cumilla", "Jashore", "Chattogram", "Barishal", "Sylhet", "Dinajpur", "Mymensingh"];

// 2026 back to 2010
export const YEARS = Array.from({ length: 17 }, (_, i) => String(2026 - i));

// CQ parts (kept for later, when CQ is switched on)
export const CQ_PARTS = [
  { label: "a", name: "Knowledge", marks: 1 },
  { label: "b", name: "Comprehension", marks: 2 },
  { label: "c", name: "Application", marks: 3 },
  { label: "d", name: "Higher ability", marks: 4 },
];

export const levelOf = (value) => LEVELS.find((l) => l.value === value);
export const categoryLabel = (level, category) =>
  levelOf(level)?.categories.find((c) => c.value === category)?.label ?? category;

// "Dhaka Board 2023", "City School (demo) 2025", "Advanced & Important"
export function sourceLabel(q) {
  if (q.category === "board") return `${q.source.board} Board ${q.source.year}`;
  if (q.category === "school") return [q.source.institution, q.source.year].filter(Boolean).join(" ");
  return categoryLabel(q.level, q.category);
}

// ---- Demo questions (invented for the demo; NOT real board or school questions) ----
// English version: ids 1-11, Bangla version: ids 12-15
// stats = { attempts, correct } from students. Some have enough answers to show a difficulty.
const mcq = (id, version, category, source, subject, chapter, createdBy, text, options, correct, explanation, stats) => ({
  id, version, level: "ssc", type: "mcq", category, source, subject, chapter, createdBy, text,
  explanation: explanation ?? "",
  createdAt: "2026-12-01T10:00:00",
  options: options.map((t, i) => ({ id: "abcd"[i], text: t, isCorrect: i === correct })),
  stats: stats ?? { attempts: 0, correct: 0 },
});

export const INITIAL_QUESTIONS = [
  mcq(1, "en", "board", { board: "Dhaka", year: "2023" }, "Physics", "Motion", 2,
    "A car starts from rest with an acceleration of $2\\,\\text{m/s}^2$. Its velocity after 5 s is:",
    ["$10\\,\\text{m/s}$", "$2.5\\,\\text{m/s}$", "$7\\,\\text{m/s}$", "$25\\,\\text{m/s}$"], 0,
    "$v = u + at = 0 + 2 \\times 5 = 10\\,\\text{m/s}$", { attempts: 120, correct: 98 }),
  mcq(2, "en", "board", { board: "Rajshahi", year: "2022" }, "Physics", "Force", 2,
    "A force of 20 N acts on a body of mass 4 kg. The acceleration of the body is:",
    ["$5\\,\\text{m/s}^2$", "$80\\,\\text{m/s}^2$", "$0.2\\,\\text{m/s}^2$", "$24\\,\\text{m/s}^2$"], 0,
    "$a = F/m = 20/4 = 5\\,\\text{m/s}^2$", { attempts: 64, correct: 35 }),
  mcq(3, "en", "board", { board: "Chattogram", year: "2024" }, "Chemistry", "Periodic Table", 5,
    "Which element has the highest electronegativity?",
    ["Fluorine", "Oxygen", "Chlorine", "Nitrogen"], 0, "", { attempts: 45, correct: 14 }),
  mcq(4, "en", "board", { board: "Dhaka", year: "2024" }, "ICT", "Number System", 2,
    "The binary form of the decimal number 10 is:",
    ["1010", "1100", "1001", "0110"], 0, "", { attempts: 12, correct: 10 }),
  mcq(5, "en", "board", { board: "Sylhet", year: "2023" }, "Higher Math", "Algebraic Expressions", 4,
    "If $x + \\frac{1}{x} = 3$, then $x^2 + \\frac{1}{x^2} = ?$",
    ["7", "9", "11", "5"], 0, "$\\left(x + \\frac{1}{x}\\right)^2 - 2 = 9 - 2 = 7$"),
  mcq(6, "en", "school", { institution: "City School (demo)", year: "2025" }, "Physics", "Work, Power and Energy", 2,
    "The SI unit of power is:",
    ["Watt", "Joule", "Newton", "Pascal"], 0, "", { attempts: 38, correct: 33 }),
  mcq(7, "en", "school", { institution: "Model High School (demo)", year: "2025" }, "ICT", "Number System", 2,
    "$(1F)_{16}$ in decimal is:",
    ["31", "15", "32", "16"], 0, "$1 \\times 16 + 15 = 31$"),
  mcq(8, "en", "school", { institution: "City School (demo)", year: "" }, "General Math", "Ratio and Proportion", 1,
    "If $a : b = 2 : 3$ and $b : c = 4 : 5$, then $a : c = ?$",
    ["8 : 15", "2 : 5", "6 : 5", "4 : 3"], 0, "$\\frac{a}{c} = \\frac{2}{3} \\times \\frac{4}{5} = \\frac{8}{15}$"),
  mcq(9, "en", "advanced", {}, "Physics", "Motion", 2,
    "A body is thrown straight up at $20\\,\\text{m/s}$. Taking $g = 10\\,\\text{m/s}^2$, the maximum height it reaches is:",
    ["20 m", "40 m", "10 m", "200 m"], 0, "$h = \\frac{u^2}{2g} = \\frac{400}{20} = 20$ m", { attempts: 31, correct: 9 }),
  mcq(10, "en", "advanced", {}, "ICT", "Programming Language", 2,
    "Which symbol ends a statement in C?",
    [";", ":", ".", ","], 0),
  mcq(11, "en", "advanced", {}, "Chemistry", "Concept of Mole and Chemical Counting", 5,
    "How many moles are there in 36 g of water ($\\text{H}_2\\text{O}$)?",
    ["2", "1", "18", "0.5"], 0, "Molar mass of water = 18 g/mol, so $36 / 18 = 2$ mol"),

  // ---- Bangla version ----
  mcq(12, "bn", "board", { board: "Dhaka", year: "2023" }, "Physics", "গতি", 2,
    "স্থির অবস্থান থেকে একটি গাড়ি $2\\,\\text{m/s}^2$ সুষম ত্বরণে চলতে শুরু করল। ৫ সেকেন্ড পর গাড়িটির বেগ কত?",
    ["১০ মি/সে", "২.৫ মি/সে", "৭ মি/সে", "২৫ মি/সে"], 0,
    "$v = u + at = 0 + 2 \\times 5 = 10$ মি/সে", { attempts: 210, correct: 171 }),
  mcq(13, "bn", "board", { board: "Rajshahi", year: "2024" }, "General Math", "ত্রিকোণমিতিক অনুপাত", 4,
    "tanθ = 1 হলে θ এর মান কত?",
    ["45°", "30°", "60°", "90°"], 0, "tan45° = 1", { attempts: 88, correct: 52 }),
  mcq(14, "bn", "school", { institution: "City School (demo)", year: "2025" }, "ICT", "সংখ্যা পদ্ধতি", 2,
    "দশমিক সংখ্যা ১০ এর বাইনারি রূপ কোনটি?",
    ["1010", "1100", "1001", "0110"], 0),
  mcq(15, "bn", "advanced", {}, "Higher Math", "ত্রিকোণমিতি", 4,
    "sinθ = $\\frac{3}{5}$ এবং θ সূক্ষ্মকোণ হলে cosθ এর মান কত?",
    ["$\\frac{4}{5}$", "$\\frac{3}{4}$", "$\\frac{5}{4}$", "$\\frac{5}{3}$"], 0,
    "cos²θ = 1 − sin²θ = 1 − $\\frac{9}{25}$ = $\\frac{16}{25}$, তাই cosθ = $\\frac{4}{5}$", { attempts: 40, correct: 13 }),
];
