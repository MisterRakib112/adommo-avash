"use client";
import { useState } from "react";
import { Modal, Input, Select, Textarea, Button } from "@/components/ui";
import QuestionCard from "@/components/questions/QuestionCard";
import { CQ_PARTS, DIFFICULTIES } from "@/lib/questionMock";

const EMPTY = {
  type: "mcq", subject: "", chapter: "", difficulty: "medium", text: "", explanation: "",
  options: ["a", "b", "c", "d"].map((id, i) => ({ id, text: "", isCorrect: i === 0 })),
  parts: CQ_PARTS.map((p) => ({ label: p.label, marks: p.marks, text: "" })),
};

// Add or edit one question.
// - initial: the question to edit (or null for a new one)
// - subjects: the subjects this user may choose
// - chapters: existing chapter names, suggested while typing
// The parent gives this component a new `key` each time it opens, so the form starts fresh.
export default function QuestionForm({ open, onClose, initial, subjects, chapters, onSave }) {
  const [q, setQ] = useState(() => ({ ...EMPTY, subject: subjects.length === 1 ? subjects[0] : "", ...initial }));
  const [errors, setErrors] = useState({});
  const isEdit = Boolean(initial?.id);

  const set = (field, value) => setQ((x) => ({ ...x, [field]: value }));
  const setOption = (i, text) => setQ((x) => ({ ...x, options: x.options.map((o, j) => (j === i ? { ...o, text } : o)) }));
  const setCorrect = (i) => setQ((x) => ({ ...x, options: x.options.map((o, j) => ({ ...o, isCorrect: j === i })) }));
  const setPart = (i, text) => setQ((x) => ({ ...x, parts: x.parts.map((p, j) => (j === i ? { ...p, text } : p)) }));

  function validate() {
    const e = {};
    if (!q.subject) e.subject = "Select a subject";
    if (!q.chapter.trim()) e.chapter = "Write the chapter name";
    if (!q.text.trim()) e.text = q.type === "mcq" ? "Write the question" : "Write the stem (scenario)";
    if (q.type === "mcq") {
      const texts = q.options.map((o) => o.text.trim());
      if (texts.some((t) => !t)) e.options = "Fill in all four options";
      else if (new Set(texts).size < 4) e.options = "Two options are the same";
    } else if (q.parts.some((p) => !p.text.trim())) {
      e.parts = "Fill in all four parts (a to d)";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSave() {
    if (!validate()) return;
    // Save only the fields that belong to this type
    const { options, parts, explanation, ...common } = q;
    const clean = { ...common, chapter: q.chapter.trim(), text: q.text.trim() };
    onSave(q.type === "mcq"
      ? { ...clean, options: options.map((o) => ({ ...o, text: o.text.trim() })), explanation: explanation.trim() }
      : { ...clean, parts: parts.map((p) => ({ ...p, text: p.text.trim() })) });
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title={isEdit ? "Edit question" : "New question"}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave}>{isEdit ? "Save changes" : "Add to bank"}</Button>
      </>}>
      <div className="space-y-4">
        {/* Type: cannot change after creating, because MCQ and CQ store different fields */}
        <div className="flex gap-2">
          {[["mcq", "MCQ"], ["cq", "CQ (creative)"]].map(([t, label]) => (
            <button key={t} type="button" disabled={isEdit} onClick={() => set("type", t)} aria-pressed={q.type === t}
              className={`rounded-lg px-4 py-2 text-sm font-medium disabled:cursor-not-allowed ${
                q.type === t ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50"
              }`}>
              {label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Select label="Subject" name="subject" value={q.subject} onChange={(e) => set("subject", e.target.value)}
            placeholder="Select subject" options={subjects.map((s) => ({ value: s, label: s }))} error={errors.subject} />
          <Input label="Chapter" name="chapter" list="chapter-list" value={q.chapter}
            onChange={(e) => set("chapter", e.target.value)} error={errors.chapter} placeholder="e.g. Vector" />
          <datalist id="chapter-list">{chapters.map((c) => <option key={c} value={c} />)}</datalist>
          <Select label="Difficulty" name="difficulty" value={q.difficulty} onChange={(e) => set("difficulty", e.target.value)}
            options={DIFFICULTIES} />
        </div>

        <p className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
          Math: write it between dollar signs, e.g. <code>{"$x^2 + \\frac{1}{2}$"}</code> or <code>{"$\\sqrt{3}$"}</code>.
          The preview below shows how students will see it.
        </p>

        <Textarea label={q.type === "mcq" ? "Question" : "Stem (scenario)"} name="text" rows={3}
          value={q.text} onChange={(e) => set("text", e.target.value)} error={errors.text} />

        {q.type === "mcq" ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">Options (select the correct one)</p>
            {q.options.map((o, i) => (
              <div key={o.id} className="flex items-center gap-2">
                <input type="radio" name="correct" checked={o.isCorrect} onChange={() => setCorrect(i)}
                  aria-label={`Option ${o.id} is correct`} className="h-4 w-4 accent-green-600" />
                <span className="w-4 text-sm font-semibold">{o.id}.</span>
                <input value={o.text} onChange={(e) => setOption(i, e.target.value)} aria-label={`Option ${o.id}`}
                  className={`flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${
                    o.isCorrect ? "border-green-400" : "border-slate-300"
                  }`} />
              </div>
            ))}
            {errors.options && <p className="text-xs text-red-600">{errors.options}</p>}
            <Textarea label="Explanation (optional, shown after the exam)" name="explanation" rows={2}
              value={q.explanation} onChange={(e) => set("explanation", e.target.value)} />
          </div>
        ) : (
          <div className="space-y-2">
            {q.parts.map((p, i) => (
              <Textarea key={p.label} name={`part-${p.label}`} rows={2} value={p.text} onChange={(e) => setPart(i, e.target.value)}
                label={`(${p.label}) ${CQ_PARTS[i].name} · ${p.marks} ${p.marks === 1 ? "mark" : "marks"}`} />
            ))}
            {errors.parts && <p className="text-xs text-red-600">{errors.parts}</p>}
          </div>
        )}

        {q.text.trim() && (
          <div>
            <p className="mb-1 text-sm font-medium text-slate-700">Preview</p>
            <QuestionCard question={q} showMeta={false} />
          </div>
        )}
      </div>
    </Modal>
  );
}
