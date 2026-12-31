// Question bank structure (the sections and choices). The questions themselves come from the API.
// The backend has the same rules in questions/models.py (CATEGORIES, ENABLED_LEVELS, ENABLED_TYPES).
//
// Version: Bangla version or English version (two separate sets of questions,
//          because Bangla-medium and English-version students sit different papers)
// Section 1: level  -> SSC or HSC
// Section 2: type   -> MCQ or CQ
// Section 3: category (where the question comes from)
//   SSC: Board, School, Advanced & Important
//   HSC: Board, College, Varsity (admission), Advanced & Important
// "All" is not a category. It is a view that shows every category together.
//
// CQs are only in the bank for now: students cannot see or answer them yet, and exams take MCQs only.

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
    enabled: true,
    categories: [
      { value: "board", label: "Board" },
      { value: "college", label: "College" },
      { value: "varsity", label: "Varsity" },
      { value: "advanced", label: "Advanced & Important" },
    ],
  },
];

export const QUESTION_TYPES = [
  { value: "mcq", label: "MCQ", enabled: true },
  { value: "cq", label: "CQ", enabled: true },
];

// Does a subject (from GET /api/subjects/) belong to this level?
export const subjectAtLevel = (subject, level) => (level === "ssc" ? subject.forSsc : subject.forHsc);

// The 9 general education boards of Bangladesh. Combined = one paper for all boards (সকল বোর্ড), as in 2018.
// Madrasah = the Madrasah board (Dakhil and Alim).
export const BOARDS = ["Dhaka", "Rajshahi", "Cumilla", "Jashore", "Chattogram", "Barishal", "Sylhet", "Dinajpur", "Mymensingh", "Combined", "Madrasah"];

// 2026 back to 2010
export const YEARS = Array.from({ length: 17 }, (_, i) => String(2026 - i));

// A CQ has 4 parts with these names, or 3 parts without names (math). The marks are a start, the teacher can change them,
// but they must add up to CQ_TOTAL. The backend checks the same.
export const CQ_PART_NAMES = { a: "Knowledge", b: "Comprehension", c: "Application", d: "Higher ability" };
export const CQ_MARKS = { 3: [2, 4, 4], 4: [1, 2, 3, 4] };
export const CQ_TOTAL = 10;

export const levelOf = (value) => LEVELS.find((l) => l.value === value);
export const categoryLabel = (level, category) =>
  levelOf(level)?.categories.find((c) => c.value === category)?.label ?? category;

// "Dhaka Board 2023", "City School (demo) 2025", "BUET 24-25", "Advanced & Important"
export function sourceLabel(q) {
  if (q.category === "board") return `${q.board} Board ${q.year}`;
  if (["school", "college", "varsity"].includes(q.category)) return [q.institution, q.year].filter(Boolean).join(" ");
  return categoryLabel(q.level, q.category);
}
