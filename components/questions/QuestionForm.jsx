"use client";
import { useRef, useState } from "react";
import { Modal, Input, Select, Textarea, Button } from "@/components/ui";
import QuestionCard from "@/components/questions/QuestionCard";
import SymbolToolbar from "@/components/math/SymbolToolbar";
import { insertAtCursor } from "@/lib/insertAtCursor";
import { LEVELS, VERSIONS, BOARDS, YEARS, categoryLabel, levelOf, subjectAtLevel } from "@/lib/questionConfig";
import { fieldErrors } from "@/lib/api";
import { MIN_ATTEMPTS } from "@/lib/difficulty";

// Sections where the question comes from a named place
const FROM_INSTITUTION = ["school", "college", "varsity"];

// Add or edit one MCQ.
// - initial:  the question to edit, or { version, level, category } from the tab the user is on
// - subjects: subjects this user may choose, from GET /api/subjects/ (a teacher only gets their own)
// - onSave(question) sends it to the server (async; may throw an ApiError, shown in the form)
// - chapters: existing chapter names, suggested while typing
// The parent removes this component when it closes, so each time it opens the form starts fresh.
export default function QuestionForm({ open, onClose, initial, subjects, chapters, onSave }) {
  const [q, setQ] = useState(() => ({
    version: "bn", level: "ssc", type: "mcq", category: "board", board: "", year: "", institution: "", subject: "", chapter: "", text: "", explanation: "",
    options: ["a", "b", "c", "d"].map((id, i) => ({ id, text: "", isCorrect: i === 0 })),
    ...initial,
  }));
  const [tried, setTried] = useState(false); // becomes true after the first "Save" click
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(initial?.id);

  const levelSubjects = subjects.filter((s) => subjectAtLevel(s, q.level)).map((s) => s.name);
  const set = (field, value) => setQ((x) => ({ ...x, [field]: value }));
  const setOption = (i, text) => setQ((x) => ({ ...x, options: x.options.map((o, j) => (j === i ? { ...o, text } : o)) }));
  const setCorrect = (i) => setQ((x) => ({ ...x, options: x.options.map((o, j) => ({ ...o, isCorrect: j === i })) }));

  // ---- Symbol toolbar ----
  // Every text field has data-field="...". When one gets focus we remember it,
  // so a symbol click knows where to go.
  const lastField = useRef(null);
  const [symbolHint, setSymbolHint] = useState("");

  function rememberField(e) {
    if (e.target.dataset?.field) {
      lastField.current = e.target;
      setSymbolHint("");
    }
  }

  function setField(name, value) {
    if (name.startsWith("option-")) setOption(Number(name.slice(7)), value);
    else set(name, value);
  }

  function handleInsert(sym) {
    const el = lastField.current;
    if (!el) return setSymbolHint("Click inside the question, an option or the explanation first.");
    const { value, placeCursor } = insertAtCursor(el, sym);
    setField(el.dataset.field, value);
    requestAnimationFrame(placeCursor); // after React has updated the field
  }

  // Changing the category clears source details that belong to the old category
  function changeCategory(category) {
    setQ((x) => ({ ...x, category, board: "", year: "", institution: "" }));
  }

  // Sections and subjects differ per level
  function changeLevel(level) {
    setQ((x) => ({ ...x, level, subject: "" }));
    changeCategory(levelOf(level).categories[0].value);
  }

  // After the first save attempt, errors are re-checked on every change,
  // so each message disappears as soon as the field is fixed.
  const errors = { ...(serverError?.fields ?? {}), ...(tried ? findErrors(q) : {}) };

  async function handleSave() {
    setTried(true);
    if (Object.keys(findErrors(q)).length > 0) return;
    setSaving(true);
    setServerError(null);
    try {
      await onSave({
        ...q,
        chapter: q.chapter.trim(),
        text: q.text.trim(),
        explanation: q.explanation.trim(),
        institution: q.institution.trim(),
        options: q.options.map((o) => ({ ...o, text: o.text.trim() })),
      });
    } catch (err) {
      setServerError({ message: err.message, fields: fieldErrors(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title={isEdit ? "Edit MCQ" : "New MCQ"}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} loading={saving}>{isEdit ? "Save changes" : "Add to bank"}</Button>
      </>}>
      <div className="space-y-4">
        {/* Where does the question belong? (only levels that are switched on can be chosen) */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label="Version" name="version" value={q.version} onChange={(e) => set("version", e.target.value)}
            options={VERSIONS.map((v) => ({ value: v.value, label: v.label }))} />
          <Select label="Level" name="level" value={q.level} onChange={(e) => changeLevel(e.target.value)}
            options={LEVELS.filter((l) => l.enabled).map((l) => ({ value: l.value, label: l.label }))}
            disabled={isEdit} />
          <Select label="Section" name="category" value={q.category} onChange={(e) => changeCategory(e.target.value)}
            options={levelOf(q.level).categories.map((c) => ({ value: c.value, label: `${c.label} MCQ` }))} />
        </div>

        {q.category === "board" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Board" name="board" value={q.board} onChange={(e) => set("board", e.target.value)}
              placeholder="Select board" options={BOARDS.map((b) => ({ value: b, label: b }))} error={errors.board} />
            <Select label="Exam year" name="year" value={q.year} onChange={(e) => set("year", e.target.value)}
              placeholder="Select year" options={YEARS.map((y) => ({ value: y, label: y }))} error={errors.year} />
          </div>
        )}
        {FROM_INSTITUTION.includes(q.category) && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label={`${categoryLabel(q.level, q.category)} name`} name="institution" value={q.institution}
              placeholder={q.category === "varsity" ? "e.g. BUET 24-25" : undefined}
              onChange={(e) => set("institution", e.target.value)} error={errors.institution} />
            {/* An admission test has a session (24-25), which is written with the name */}
            {q.category !== "varsity" && (
              <Select label="Year (optional)" name="year" value={q.year} onChange={(e) => set("year", e.target.value)}
                placeholder="Not known" options={YEARS.map((y) => ({ value: y, label: y }))} />
            )}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Subject" name="subject" value={q.subject} onChange={(e) => set("subject", e.target.value)}
            placeholder="Select subject" options={levelSubjects.map((s) => ({ value: s, label: s }))} error={errors.subject} />
          <Input label="Chapter" name="chapter" list="chapter-list" value={q.chapter}
            onChange={(e) => set("chapter", e.target.value)} error={errors.chapter} placeholder="e.g. Motion" />
          <datalist id="chapter-list">{chapters.map((c) => <option key={c} value={c} />)}</datalist>
        </div>

        {/* Everything inside this box can receive symbols */}
        <div className="space-y-4" onFocus={rememberField}>
        <div className="sticky -top-6 z-10 space-y-1 bg-surface pb-1 pt-2">
          <SymbolToolbar onInsert={handleInsert} />
          <p className={`text-xs ${symbolHint ? "text-danger" : "text-muted"}`}>
            {symbolHint || "Click in a field, then click a symbol. Advanced math can also be typed between $ signs, e.g. $\\frac{1}{2}$."}
          </p>
        </div>

        <Textarea label="Question" name="text" data-field="text" rows={3} value={q.text}
          onChange={(e) => set("text", e.target.value)} error={errors.text} lang={q.version} />

        <div className="space-y-2">
          <p className="text-sm font-medium text-ink">Options (select the correct one)</p>
          {q.options.map((o, i) => (
            <div key={o.id} className="flex items-center gap-2">
              <input type="radio" name="correct" checked={o.isCorrect} onChange={() => setCorrect(i)}
                aria-label={`Option ${o.id} is correct`} className="h-4 w-4 accent-green-600" />
              <span className="w-4 text-sm font-semibold">{o.id}.</span>
              <input value={o.text} onChange={(e) => setOption(i, e.target.value)} aria-label={`Option ${o.id}`}
                data-field={`option-${i}`} lang={q.version}
                className={`flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent ${
                  o.isCorrect ? "border-success/60" : "border-line-strong"
                }`} />
            </div>
          ))}
          {errors.options && <p className="text-xs text-danger">{errors.options}</p>}
        </div>

        <Textarea label="Explanation (optional, shown after the exam)" name="explanation" data-field="explanation" rows={2}
          value={q.explanation} onChange={(e) => set("explanation", e.target.value)} lang={q.version} />
        </div>

        <p className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-muted">
          Difficulty is not chosen here. After at least {MIN_ATTEMPTS} students answer this question in exams,
          the site sets it to Easy, Medium or Hard from the percentage of correct answers.
        </p>

        {serverError && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{serverError.message}</p>
        )}

        {q.text.trim() && (
          <div>
            <p className="mb-1 text-sm font-medium text-ink">Preview</p>
            <QuestionCard question={q} showMeta={false} />
          </div>
        )}
      </div>
    </Modal>
  );
}

// Returns { field: "message" } for every problem in the form (empty object = valid)
function findErrors(q) {
  const e = {};
  if (q.category === "board") {
    if (!q.board) e.board = "Select the board";
    if (!q.year) e.year = "Select the year";
  }
  if (FROM_INSTITUTION.includes(q.category) && !q.institution.trim()) e.institution = `Write the ${q.category} name`;
  if (!q.subject) e.subject = "Select a subject";
  if (!q.chapter.trim()) e.chapter = "Write the chapter name";
  if (!q.text.trim()) e.text = "Write the question";
  const texts = q.options.map((o) => o.text.trim());
  if (texts.some((t) => !t)) e.options = "Fill in all four options";
  else if (new Set(texts).size < 4) e.options = "Two options are the same";
  return e;
}
