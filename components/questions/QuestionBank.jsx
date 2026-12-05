"use client";
import { useState } from "react";
import { Button, Input, Select, Modal, useToast } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import QuestionCard from "@/components/questions/QuestionCard";
import QuestionForm from "@/components/questions/QuestionForm";
import { useQuestions, saveQuestion, deleteQuestion } from "@/lib/questionStore";
import { DIFFICULTIES } from "@/lib/questionMock";
import { SUBJECTS, TEACHERS } from "@/lib/routineMock";

// The question bank page. Used by app/admin/questions and app/teacher/questions.
// Admin: all subjects, can edit every question.
// Teacher: only their own subjects when adding, can edit only their own questions.
export default function QuestionBank() {
  const { user } = useAuth();
  const toast = useToast();
  const questions = useQuestions();
  const isAdmin = user.role === "admin";
  const mySubjects = isAdmin ? SUBJECTS : TEACHERS.find((t) => t.id === user.id)?.subjects ?? [];

  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [subject, setSubject] = useState("");
  const [chapter, setChapter] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  const [showAnswers, setShowAnswers] = useState(true);
  const [form, setForm] = useState(null); // null or { key, initial }
  const [toDelete, setToDelete] = useState(null);

  const canEdit = (q) => isAdmin || q.createdBy === user.id;
  const chaptersOf = (subj) => [...new Set(questions.filter((q) => !subj || q.subject === subj).map((q) => q.chapter))].sort();

  const text = search.trim().toLowerCase();
  const filtered = questions.filter((q) =>
    (!type || q.type === type) &&
    (!subject || q.subject === subject) &&
    (!chapter || q.chapter === chapter) &&
    (!difficulty || q.difficulty === difficulty) &&
    (!onlyMine || q.createdBy === user.id) &&
    (!text || q.text.toLowerCase().includes(text) || q.chapter.toLowerCase().includes(text))
  );

  function handleSave(question) {
    saveQuestion(question, user.id);
    toast(question.id ? "Question updated" : "Question added to the bank", "success");
    setForm(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Question bank</h1>
          <p className="text-sm text-slate-500">
            {questions.length} questions · {questions.filter((q) => q.type === "mcq").length} MCQ ·{" "}
            {questions.filter((q) => q.type === "cq").length} CQ
          </p>
        </div>
        <Button onClick={() => setForm({ key: Date.now(), initial: null })}>+ New question</Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <Input label="Search" name="search" placeholder="Words in question or chapter" value={search}
          onChange={(e) => setSearch(e.target.value)} />
        <Select label="Type" name="type" value={type} onChange={(e) => setType(e.target.value)} placeholder="All types"
          options={[{ value: "mcq", label: "MCQ" }, { value: "cq", label: "CQ" }]} />
        <Select label="Subject" name="subjectFilter" value={subject} placeholder="All subjects"
          onChange={(e) => { setSubject(e.target.value); setChapter(""); }}
          options={SUBJECTS.map((s) => ({ value: s, label: s }))} />
        <Select label="Chapter" name="chapterFilter" value={chapter} onChange={(e) => setChapter(e.target.value)}
          placeholder="All chapters" options={chaptersOf(subject).map((c) => ({ value: c, label: c }))} />
        <Select label="Difficulty" name="difficultyFilter" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}
          placeholder="Any difficulty" options={DIFFICULTIES} />
        <div className="flex flex-wrap gap-4 text-sm text-slate-600 sm:col-span-2 lg:col-span-5">
          {!isAdmin && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Only my questions
            </label>
          )}
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} /> Show answers
          </label>
          <span className="ml-auto text-slate-400">Showing {filtered.length} of {questions.length}</span>
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No questions match these filters.
          </p>
        )}
        {filtered.map((q) => (
          <QuestionCard key={q.id} question={q} showAnswer={showAnswers}>
            {canEdit(q) ? (
              <>
                <button className="text-sm font-medium text-indigo-600 hover:underline"
                  onClick={() => setForm({ key: Date.now(), initial: q })}>Edit</button>
                <button className="text-sm font-medium text-red-600 hover:underline" onClick={() => setToDelete(q)}>Delete</button>
              </>
            ) : (
              <span className="text-xs text-slate-400">Only the author or admin can edit this question</span>
            )}
          </QuestionCard>
        ))}
      </div>

      {form && (
        <QuestionForm key={form.key} open initial={form.initial} subjects={mySubjects}
          chapters={chaptersOf("")} onClose={() => setForm(null)} onSave={handleSave} />
      )}

      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Delete this question?"
        footer={<>
          <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => { deleteQuestion(toDelete.id); setToDelete(null); toast("Question deleted", "info"); }}>
            Delete
          </Button>
        </>}>
        <p className="text-sm text-slate-600">This removes it from the bank. This cannot be undone.</p>
      </Modal>
    </div>
  );
}
