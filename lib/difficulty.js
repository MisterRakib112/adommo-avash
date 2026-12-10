// Difficulty is NOT chosen by the teacher. It is measured from student results.
//
// Each question has attempts and correct (from the API). Every time a student answers it in an
// exam (Phase 4), attempts goes up by 1, and correct goes up by 1 if the answer was right.
//
// Rule (the "difficulty index" used in exam analysis):
//   correct rate = correct / attempts
//   70% or more  -> Easy
//   40% to 69%   -> Medium
//   below 40%    -> Hard
// We wait for at least MIN_ATTEMPTS answers, because a few answers are not enough to judge.

export const MIN_ATTEMPTS = 30;

export const DIFFICULTY_FILTERS = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
  { value: "unmeasured", label: "Not measured yet" },
];

// Returns { value, label, color, rate }. The backend uses the same rule (Question.difficulty).
export function getDifficulty(question) {
  const attempts = question?.attempts ?? 0;
  const correct = question?.correct ?? 0;
  if (attempts < MIN_ATTEMPTS) {
    return { value: "unmeasured", label: `Not measured yet (${attempts}/${MIN_ATTEMPTS} answers)`, color: "gray", rate: null };
  }
  const rate = correct / attempts;
  if (rate >= 0.7) return { value: "easy", label: "Easy", color: "green", rate };
  if (rate >= 0.4) return { value: "medium", label: "Medium", color: "yellow", rate };
  return { value: "hard", label: "Hard", color: "red", rate };
}
