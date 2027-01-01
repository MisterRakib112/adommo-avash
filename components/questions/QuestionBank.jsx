"use client";
import { useState } from "react";
import { Button, Input, Select, Modal, useToast } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import LongList from "@/components/questions/LongList";
import QuestionCard from "@/components/questions/QuestionCard";
import QuestionForm from "@/components/questions/QuestionForm";
import LoadState from "@/components/shared/LoadState";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { VERSIONS, LEVELS, QUESTION_TYPES, BOARDS, YEARS, levelOf, subjectAtLevel } from "@/lib/questionConfig";
import { getDifficulty, DIFFICULTY_FILTERS } from "@/lib/difficulty";

// The question bank page. Used by app/admin/questions and app/teacher/questions.
//   Version:   Bangla Version / English Version (two separate banks)
//   Section 1: level tabs (SSC / HSC)
//   Section 2: type tabs (MCQ / CQ)
//   Section 3: category tabs (All, Board, School, Advanced & Important ...)
// Admin: all subjects, can edit every question.
// Teacher: adds questions only for their own subjects, edits only their own questions.
export default function QuestionBank() {
  const { user } = useAuth();
  const toast = useToast();
  // The whole bank is loaded once; tabs and filters then work instantly in the browser.
  // (If the bank grows to thousands of questions, the filters can be sent to the server instead:
  //  GET /api/questions/ already accepts ?version=&level=&category=&subject=&search=...)
  const bank = useApi("/questions/");
  const subjects = useApi("/subjects/");
  const questions = bank.data ?? [];
  const isAdmin = user.role === "admin";
  const allSubjects = subjects.data ?? [];
  const mySubjects = isAdmin ? allSubjects : allSubjects.filter((s) => user.subjects?.includes(s.name));

  const [version, setVersion] = useState("bn");
  const [level, setLevel] = useState("ssc");
  const [type, setType] = useState("mcq");
  const [category, setCategory] = useState("all");
  const [filters, setFilters] = useState({ search: "", subject: "", chapter: "", board: "", year: "", difficulty: "" });
  const [onlyMine, setOnlyMine] = useState(false);
  const [showAnswers, setShowAnswers] = useState(true);
  const [form, setForm] = useState(null); // null (closed) or { initial } (open)
  const [toDelete, setToDelete] = useState(null);

  const levelInfo = levelOf(level);
  const typeInfo = QUESTION_TYPES.find((t) => t.value === type);
  const sectionOpen = levelInfo.enabled && typeInfo.enabled;

  const setFilter = (field, value) => setFilters((f) => ({ ...f, [field]: value }));
  const resetFilters = () => setFilters({ search: "", subject: "", chapter: "", board: "", year: "", difficulty: "" });

  // Questions of the chosen version + level + type (+ category, unless "all")
  const inVersion = questions.filter((q) => q.version === version);
  const inSection = inVersion.filter((q) => q.level === level && q.type === type);
  const inCategory = inSection.filter((q) => category === "all" || q.category === category);
  const chapters = [...new Set(inSection.filter((q) => !filters.subject || q.subject === filters.subject).map((q) => q.chapter))].sort();

  const text = filters.search.trim().toLowerCase();
  const filtered = inCategory.filter((q) =>
    (!filters.subject || q.subject === filters.subject) &&
    (!filters.chapter || q.chapter === filters.chapter) &&
    (!filters.board || q.board === filters.board) &&
    (!filters.year || q.year === filters.year) &&
    (!filters.difficulty || getDifficulty(q).value === filters.difficulty) &&
    (!onlyMine || q.createdBy === user.id) &&
    (!text || [q.text, q.chapter, q.institution, ...(q.parts ?? []).map((p) => p.text)].some((s) => s.toLowerCase().includes(text)))
  );

  const canEdit = (q) => isAdmin || q.createdBy === user.id;

  // Throws on error; QuestionForm shows the message
  async function handleSave(question) {
    if (question.id) await api.put(`/questions/${question.id}/`, question);
    else await api.post("/questions/", question);
    toast(question.id ? "Question updated" : "Question added to the bank", "success");
    setForm(null);
    bank.reload();
  }

  async function handleDelete() {
    try {
      await api.del(`/questions/${toDelete.id}/`);
      toast("Question deleted", "info");
      bank.reload();
    } catch (err) {
      toast(err.message, "error"); // e.g. "This question is used in an exam"
    }
    setToDelete(null);
  }

  function openNew() {
    setForm({ initial: { version, level, type, category: category === "all" ? levelInfo.categories[0].value : category } });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Question bank</h1>
          <p className="text-sm text-muted">{questions.length} questions in total</p>
        </div>
        {sectionOpen && <Button onClick={openNew}>+ New {levelInfo.label} {typeInfo.label}</Button>}
      </div>

      {/* Version: two separate banks */}
      <div className="inline-flex rounded-lg bg-surface-2 p-1">
        {VERSIONS.map((v) => (
          <button key={v.value} aria-pressed={version === v.value}
            onClick={() => { setVersion(v.value); setCategory("all"); resetFilters(); }}
            className={`rounded-md px-4 py-1.5 text-sm font-semibold press ${
              version === v.value ? "bg-surface text-accent shadow-sm" : "text-muted hover:text-ink"
            }`}>
            {v.label} <span className="font-normal text-muted">{questions.filter((q) => q.version === v.value).length}</span>
          </button>
        ))}
      </div>

      {/* Section 1: level */}
      <TabRow
        items={LEVELS.map((l) => ({ value: l.value, label: l.label, soon: !l.enabled }))}
        active={level}
        onChange={(v) => { setLevel(v); setCategory("all"); resetFilters(); }}
        big
      />

      {/* Section 2: type */}
      <TabRow
        items={QUESTION_TYPES.map((t) => ({ value: t.value, label: t.label, soon: !t.enabled }))}
        active={type}
        onChange={(v) => { setType(v); setCategory("all"); resetFilters(); }}
      />

      {/* Section 3: category */}
      <TabRow
        items={[
          { value: "all", label: `All ${typeInfo.label}`, count: inSection.length },
          ...levelInfo.categories.map((c) => ({
            value: c.value,
            label: `${c.label} ${typeInfo.label}`,
            count: inSection.filter((q) => q.category === c.value).length,
          })),
        ]}
        active={category}
        onChange={(v) => { setCategory(v); setFilter("board", ""); setFilter("year", ""); }}
        pills
      />

      <LoadState loading={bank.loading || subjects.loading} error={bank.error || subjects.error} onRetry={bank.reload}>
      {!sectionOpen ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface p-10 text-center">
          <p className="font-semibold text-ink">{levelInfo.label} {typeInfo.label}: coming soon</p>
          <p className="mt-1 text-sm text-muted">
            The sections are ready ({levelInfo.categories.map((c) => c.label).join(", ")}). Questions can be added once this part is switched on.
          </p>
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="Search" name="search" placeholder={["school", "college", "varsity"].includes(category) ? `Question, chapter or ${category}` : "Question or chapter"}
              value={filters.search} onChange={(e) => setFilter("search", e.target.value)} />
            <Select label="Subject" name="subjectFilter" value={filters.subject} placeholder="All subjects"
              onChange={(e) => setFilters((f) => ({ ...f, subject: e.target.value, chapter: "" }))}
              options={allSubjects.filter((s) => subjectAtLevel(s, level)).map((s) => ({ value: s.name, label: s.name }))} />
            <Select label="Chapter" name="chapterFilter" value={filters.chapter} onChange={(e) => setFilter("chapter", e.target.value)}
              placeholder="All chapters" options={chapters.map((c) => ({ value: c, label: c }))} />
            {type === "mcq" && (
              <Select label="Difficulty" name="difficultyFilter" value={filters.difficulty}
                onChange={(e) => setFilter("difficulty", e.target.value)} placeholder="Any" options={DIFFICULTY_FILTERS} />
            )}
            {category === "board" && (
              <Select label="Board" name="boardFilter" value={filters.board} onChange={(e) => setFilter("board", e.target.value)}
                placeholder="All boards" options={BOARDS.map((b) => ({ value: b, label: b }))} />
            )}
            {["board", "school", "college"].includes(category) && (
              <Select label="Year" name="yearFilter" value={filters.year} onChange={(e) => setFilter("year", e.target.value)}
                placeholder="All years" options={YEARS.map((y) => ({ value: y, label: y }))} />
            )}
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted sm:col-span-2 lg:col-span-4">
              {!isAdmin && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Only my questions
                </label>
              )}
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} /> Show answers
              </label>
              <span className="ml-auto text-muted">Showing {filtered.length} of {inCategory.length}</span>
            </div>
          </div>

          {/* List */}
          <div className="space-y-3">
            {filtered.length === 0 && (
              <p className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center text-sm text-muted">
                No questions here yet.
              </p>
            )}
            <LongList items={filtered}>{(q) => (
              <QuestionCard key={q.id} question={q} showAnswer={showAnswers}>
                {canEdit(q) ? (
                  <>
                    <button className="text-sm font-medium text-accent hover:underline"
                      onClick={() => setForm({ initial: q })}>Edit</button>
                    <button className="text-sm font-medium text-danger hover:underline" onClick={() => setToDelete(q)}>Delete</button>
                  </>
                ) : (
                  <span className="text-xs text-muted">Only the author or admin can edit this question</span>
                )}
              </QuestionCard>
            )}</LongList>
          </div>
        </>
      )}
      </LoadState>

      {form && (
        <QuestionForm open initial={form.initial} subjects={mySubjects}
          chapters={[...new Set(questions.map((q) => q.chapter))].sort()}
          onClose={() => setForm(null)} onSave={handleSave} />
      )}

      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Delete this question?"
        footer={<>
          <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete}>
            Delete
          </Button>
        </>}>
        <p className="text-sm text-muted">This removes it from the bank, including its answer statistics. This cannot be undone.</p>
      </Modal>
    </div>
  );
}

// A row of tabs. `soon` items are shown with a "Soon" tag.
function TabRow({ items, active, onChange, big = false, pills = false }) {
  return (
    <div className={`flex gap-2 overflow-x-auto ${pills ? "" : "border-b border-line"}`}>
      {items.map((it) => {
        const isActive = active === it.value;
        const cls = pills
          ? `rounded-full px-4 py-1.5 text-sm font-medium ${isActive ? "bg-purple text-white" : "bg-surface text-muted ring-1 ring-line hover:bg-surface-2"}`
          : `border-b-2 px-4 py-2 font-semibold ${big ? "text-base" : "text-sm"} ${
              isActive ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink"
            }`;
        return (
          <button key={it.value} onClick={() => onChange(it.value)} aria-pressed={isActive} className={`whitespace-nowrap ${cls}`}>
            {it.label}
            {it.count !== undefined && <span className={`ml-1.5 ${isActive ? "text-white/90" : "text-muted"}`}>{it.count}</span>}
            {it.soon && <span className="ml-1.5 rounded bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning">Soon</span>}
          </button>
        );
      })}
    </div>
  );
}
