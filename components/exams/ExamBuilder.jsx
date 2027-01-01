"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Input, Select, useToast } from "@/components/ui";
import MathText from "@/components/shared/MathText";
import LongList from "@/components/questions/LongList";
import QuestionCard from "@/components/questions/QuestionCard";
import LoadState from "@/components/shared/LoadState";
import { api, fieldErrors, withQuery } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { toLocalInput } from "@/lib/time";
import { CQ_TOTAL, LEVELS, VERSIONS, levelOf, subjectAtLevel } from "@/lib/questionConfig";

const KINDS = [
  { value: "daily", label: "Daily", minutes: 20 },
  { value: "weekly", label: "Weekly", minutes: 40 },
  { value: "monthly", label: "Monthly", minutes: 60 },
];

const TYPES = [
  { value: "mcq", label: "MCQ, answered on the phone" },
  { value: "cq", label: "CQ, written on paper" },
];

// Create or edit an exam: details on the left, questions from the bank on the right.
// - exam:     the exam being edited (from GET /api/exams/:id/) or null for a new one
// - basePath: where the exam list lives, e.g. "/admin/exams"
// - subjects: subjects this user may make exams for
export default function ExamBuilder({ exam, basePath, subjects }) {
  const router = useRouter();
  const toast = useToast();
  const batches = useApi("/batches/");

  const [form, setForm] = useState(() => startingForm(exam));
  const [selected, setSelected] = useState(exam?.questions ?? []); // question ids, in order
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [pick, setPick] = useState({ category: "", chapter: "", search: "" });

  // Questions that fit this exam: the same type, version, level and subject
  const bank = useApi(form.subject ? withQuery("/questions/", { type: form.type, version: form.version, level: form.level, subject: form.subject }) : null);
  const pool = form.subject ? bank.data ?? [] : [];
  const byId = Object.fromEntries(pool.map((q) => [q.id, q]));
  const chapters = [...new Set(pool.map((q) => q.chapter))].sort();
  const shown = pool.filter((q) =>
    (!pick.category || q.category === pick.category) &&
    (!pick.chapter || q.chapter === pick.chapter) &&
    (!pick.search || q.text.toLowerCase().includes(pick.search.toLowerCase()))
  );
  const isCq = form.type === "cq";
  const batchOptions = (batches.data ?? []).filter((b) => b.isActive && b.level === form.level && b.version === form.version);

  function set(field, value) {
    setErrors((e) => ({ ...e, [field]: undefined }));
    // A different type, version, level or subject means the chosen questions no longer fit
    if (["type", "version", "level", "subject"].includes(field) && selected.length) setSelected([]);
    if (field === "level") setPick((p) => ({ ...p, category: "", chapter: "" })); // each level has its own sections
    setForm((f) => {
      const next = { ...f, [field]: value };
      // A different version or level also means different batches
      if (field === "version" || field === "level") next.batches = [];
      // Suggest a duration for the exam kind (only if the user had not changed it)
      if (field === "kind" && KINDS.some((k) => k.minutes === Number(f.durationMinutes))) {
        next.durationMinutes = KINDS.find((k) => k.value === value).minutes;
      }
      return next;
    });
  }

  const toggleBatch = (id) => set("batches", form.batches.includes(id) ? form.batches.filter((b) => b !== id) : [...form.batches, id]);
  const toggleQuestion = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const move = (index, dir) =>
    setSelected((s) => {
      const next = [...s];
      [next[index], next[index + dir]] = [next[index + dir], next[index]];
      return next;
    });

  // Add up to n random questions from the current filter that are not chosen yet
  function addRandom(n) {
    const free = shown.filter((q) => !selected.includes(q.id)).map((q) => q.id);
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [free[i], free[j]] = [free[j], free[i]];
    }
    setSelected((s) => [...s, ...free.slice(0, n)]);
  }

  // Next.js keeps visited pages alive in the background, so a "New exam" page would
  // still show the last exam next time. Clear the form before leaving.
  function leave() {
    if (!exam) {
      setForm(startingForm(null));
      setSelected([]);
      setErrors({});
      setPick({ category: "", chapter: "", search: "" });
    }
    router.push(basePath);
  }

  function validate() {
    const e = {};
    if (form.title.trim().length < 3) e.title = "Write a title";
    if (!form.subject) e.subject = "Select a subject";
    if (form.batches.length === 0) e.batches = "Choose at least one batch";
    if (!form.startAt) e.startAt = "Choose the start date and time";
    const d = Number(form.durationMinutes);
    if (!(d >= 5 && d <= 240)) e.durationMinutes = "Between 5 and 240 minutes";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;
    const body = {
      ...form,
      title: form.title.trim(),
      durationMinutes: Number(form.durationMinutes),
      startAt: new Date(form.startAt).toISOString(), // the browser's local time -> exact moment
      questionIds: selected,
    };
    setSaving(true);
    try {
      if (exam) await api.put(`/exams/${exam.id}/`, body);
      else await api.post("/exams/", body);
      toast(exam ? "Exam saved" : "Exam created as a draft", "success");
      leave();
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors(Object.keys(fe).length ? fe : { form: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
      {/* ---- Left: exam details + chosen questions ---- */}
      <div className="space-y-4 xl:sticky xl:top-20 xl:-m-1 xl:max-h-[calc(100dvh-6rem)] xl:self-start xl:overflow-y-auto xl:p-1">
        <Card title="Exam details">
          <div className="space-y-3">
            <Input label="Title" name="title" value={form.title} onChange={(e) => set("title", e.target.value)} error={errors.title}
              placeholder="e.g. Physics daily exam - Motion" />
            <Select label="Questions" name="type" value={form.type} onChange={(e) => set("type", e.target.value)} options={TYPES} />
            {isCq && (
              <p className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-muted">
                Students write on paper and send photos. After the end they have 15 more minutes for the photos. Then a teacher gives the marks in CQ review.
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Select label="Type" name="kind" value={form.kind} onChange={(e) => set("kind", e.target.value)} options={KINDS} />
              <Input label="Duration (min)" name="durationMinutes" type="number" min={5} max={240} value={form.durationMinutes}
                onChange={(e) => set("durationMinutes", e.target.value)} error={errors.durationMinutes} />
              <Select label="Version" name="version" value={form.version} onChange={(e) => set("version", e.target.value)}
                options={VERSIONS.map((v) => ({ value: v.value, label: v.label }))} />
              <Select label="Level" name="level" value={form.level} onChange={(e) => set("level", e.target.value)}
                options={LEVELS.filter((l) => l.enabled).map((l) => ({ value: l.value, label: l.label }))} />
            </div>
            <Select label="Subject" name="subject" value={form.subject} onChange={(e) => set("subject", e.target.value)} error={errors.subject}
              placeholder="Select subject" options={subjects.filter((s) => subjectAtLevel(s, form.level)).map((s) => ({ value: s.name, label: s.name }))} />
            <Input label="Starts at" name="startAt" type="datetime-local" value={form.startAt} onChange={(e) => set("startAt", e.target.value)} error={errors.startAt} />

            <fieldset className="space-y-1">
              <legend className="text-sm font-medium text-ink">Batches</legend>
              {batchOptions.length === 0 && <p className="text-xs text-muted">No active {form.level.toUpperCase()} batch in this version.</p>}
              <div className="flex flex-wrap gap-2">
                {batchOptions.map((b) => (
                  <button key={b.id} type="button" aria-pressed={form.batches.includes(b.id)} onClick={() => toggleBatch(b.id)}
                    className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                      form.batches.includes(b.id) ? "bg-purple text-white" : "bg-surface text-muted ring-1 ring-line-strong hover:bg-surface-2"
                    }`}>
                    {b.name}
                  </button>
                ))}
              </div>
              {errors.batches && <p className="text-xs text-danger">{errors.batches}</p>}
            </fieldset>

            {!isCq && (
              <>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={form.shuffleQuestions} onChange={(e) => set("shuffleQuestions", e.target.checked)} />
                  Shuffle question order for each student
                </label>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={form.shuffleOptions} onChange={(e) => set("shuffleOptions", e.target.checked)} />
                  Shuffle options (a-d) for each student
                </label>
              </>
            )}
          </div>
        </Card>

        <Card title={`Chosen questions (${selected.length}) · ${selected.length * (isCq ? CQ_TOTAL : 1)} marks`}>
          {selected.length === 0 ? (
            <p className="text-sm text-muted">Pick questions from the bank on the right.</p>
          ) : (
            <ol className="max-h-72 space-y-1 overflow-y-auto">
              {selected.map((id, i) => (
                <li key={id} className="flex items-center gap-2 rounded-lg bg-surface-2 px-2 py-1.5 text-sm">
                  <span className="w-5 text-right font-semibold text-muted">{i + 1}.</span>
                  <span className="line-clamp-1 flex-1">{byId[id] ? <MathText text={byId[id].text} /> : `Question #${id}`}</span>
                  <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="px-1 text-muted disabled:opacity-30">↑</button>
                  <button aria-label="Move down" disabled={i === selected.length - 1} onClick={() => move(i, 1)} className="px-1 text-muted disabled:opacity-30">↓</button>
                  <button aria-label="Remove" onClick={() => toggleQuestion(id)} className="px-1 text-danger">×</button>
                </li>
              ))}
            </ol>
          )}
          {errors.questionIds && <p className="mt-2 text-xs text-danger">{errors.questionIds}</p>}
        </Card>

        {(errors.form || errors.detail) && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{errors.form || errors.detail}</p>}
        <div className="flex gap-2">
          <Button variant="outline" onClick={leave}>Cancel</Button>
          <Button onClick={handleSave} loading={saving}>{exam ? "Save exam" : "Save as draft"}</Button>
        </div>
        <p className="text-xs text-muted">Students see the exam only after you publish it from the exam list.</p>
      </div>

      {/* ---- Right: question bank ---- */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-4">
          <div className="w-44">
            <Select label="Section" name="pickCategory" value={pick.category} placeholder="All sections"
              onChange={(e) => setPick((p) => ({ ...p, category: e.target.value }))}
              options={levelOf(form.level).categories.map((c) => ({ value: c.value, label: c.label }))} />
          </div>
          <div className="w-48">
            <Select label="Chapter" name="pickChapter" value={pick.chapter} placeholder="All chapters"
              onChange={(e) => setPick((p) => ({ ...p, chapter: e.target.value }))} options={chapters.map((c) => ({ value: c, label: c }))} />
          </div>
          <div className="w-48">
            <Input label="Search" name="pickSearch" value={pick.search} onChange={(e) => setPick((p) => ({ ...p, search: e.target.value }))} />
          </div>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" size="sm" disabled={!shown.length} onClick={() => addRandom(5)}>+ 5 random</Button>
            {!isCq && <Button variant="outline" size="sm" disabled={!shown.length} onClick={() => addRandom(10)}>+ 10 random</Button>}
          </div>
        </div>

        {!form.subject ? (
          <p className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center text-sm text-muted">
            Choose a version, level and subject to see matching questions.
          </p>
        ) : (
          <LoadState loading={bank.loading} error={bank.error} onRetry={bank.reload}>
            <p className="text-sm text-muted">
              {shown.length} {VERSIONS.find((v) => v.value === form.version).short} {form.level.toUpperCase()} {form.subject} {isCq ? "CQs" : "MCQs"}
            </p>
            {shown.length === 0 && (
              <p className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center text-sm text-muted">
                No questions here. Add some in the question bank first.
              </p>
            )}
            <div className="space-y-3">
              <LongList items={shown}>{(q) => {
                const position = selected.indexOf(q.id);
                return (
                  <QuestionCard key={q.id} question={q}>
                    {position >= 0 ? (
                      <>
                        <Badge color="green">Question {position + 1} in this exam</Badge>
                        <button className="text-sm font-medium text-danger hover:underline" onClick={() => toggleQuestion(q.id)}>Remove</button>
                      </>
                    ) : (
                      <button className="text-sm font-medium text-accent hover:underline" onClick={() => toggleQuestion(q.id)}>+ Add to exam</button>
                    )}
                  </QuestionCard>
                );
              }}</LongList>
            </div>
          </LoadState>
        )}
      </div>
    </div>
  );
}

// The form values for an exam being edited, or empty values for a new exam
function startingForm(exam) {
  return {
    title: exam?.title ?? "",
    type: exam?.type ?? "mcq",
    kind: exam?.kind ?? "daily",
    version: exam?.version ?? "bn",
    level: exam?.level ?? "ssc",
    subject: exam?.subject ?? "",
    batches: exam?.batches ?? [],
    startAt: toLocalInput(exam?.startAt),
    durationMinutes: exam?.durationMinutes ?? 20,
    shuffleQuestions: exam?.shuffleQuestions ?? true,
    shuffleOptions: exam?.shuffleOptions ?? true,
  };
}
