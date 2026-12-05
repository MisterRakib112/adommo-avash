// Saves the question bank in the browser (localStorage).
// Later: GET /api/questions, POST /api/questions, PUT /api/questions/:id, DELETE /api/questions/:id
import { useEffect, useState } from "react";
import { INITIAL_QUESTIONS } from "@/lib/questionMock";

// The number goes up when the question format changes (v3 added `version`: Bangla / English).
// Old saved questions in the browser are simply ignored.
const KEY = "avash_questions_v3";
const CHANGE_EVENT = "avash-questions-change";

export function loadQuestions() {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
  }
  return INITIAL_QUESTIONS;
}

function save(questions) {
  try {
    localStorage.setItem(KEY, JSON.stringify(questions));
  } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

// Adds a new question (no id) or replaces an existing one (has id).
// Editing keeps the old stats: students' answers still count.
export function saveQuestion(question, userId) {
  const all = loadQuestions();
  if (question.id) {
    save(all.map((q) => (q.id === question.id ? { ...q, ...question, stats: q.stats, updatedAt: new Date().toISOString() } : q)));
    return question;
  }
  const created = {
    ...question,
    id: Math.max(0, ...all.map((q) => q.id)) + 1,
    createdBy: userId,
    createdAt: new Date().toISOString(),
    stats: { attempts: 0, correct: 0 },
  };
  save([created, ...all]);
  return created;
}

// Note for Phase 3.2: a question used in an exam should not be deleted (the backend will block it)
export function deleteQuestion(id) {
  save(loadQuestions().filter((q) => q.id !== id));
}

// Phase 4 calls this after a student submits an exam, for every question they answered
export function recordAnswer(questionId, wasCorrect) {
  save(
    loadQuestions().map((q) =>
      q.id === questionId
        ? { ...q, stats: { attempts: q.stats.attempts + 1, correct: q.stats.correct + (wasCorrect ? 1 : 0) } }
        : q
    )
  );
}

export function questionMarks(q) {
  return q.type === "mcq" ? 1 : q.parts.reduce((sum, p) => sum + p.marks, 0);
}

export function useQuestions() {
  const [questions, setQuestions] = useState(() => loadQuestions());
  useEffect(() => {
    const reload = () => setQuestions(loadQuestions());
    window.addEventListener("storage", reload);
    window.addEventListener(CHANGE_EVENT, reload);
    return () => {
      window.removeEventListener("storage", reload);
      window.removeEventListener(CHANGE_EVENT, reload);
    };
  }, []);
  return questions;
}
