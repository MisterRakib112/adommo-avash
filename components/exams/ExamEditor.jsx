"use client";
import Link from "next/link";
import ExamBuilder from "@/components/exams/ExamBuilder";
import LoadState from "@/components/shared/LoadState";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/lib/useApi";

// Loads what the exam builder needs. Used by the "new" and "edit" pages of the admin and the teachers.
// - id:       the draft to edit, leave it out for a new exam
// - basePath: "/admin/exams" or "/teacher/exams"
export default function ExamEditor({ id, basePath }) {
  const { user } = useAuth();
  const exam = useApi(id ? `/exams/${id}/` : null);
  const subjects = useApi("/subjects/");
  // Teachers make exams only for the subjects they teach; the server checks this too
  const mine = (subjects.data ?? []).filter((s) => user.role === "admin" || user.subjects?.includes(s.name));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{id ? "Edit exam" : "New exam"}</h1>
      <LoadState loading={exam.loading || subjects.loading} error={exam.error || subjects.error} onRetry={() => { exam.reload(); subjects.reload(); }}>
        {exam.data?.status === "published" ? (
          <p className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
            This exam is published. To change it, choose &quot;Edit or delete&quot; in the exam list first. <Link href={basePath} className="font-semibold underline">Back to exams</Link>
          </p>
        ) : mine.length === 0 ? (
          <p className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
            You have no subjects yet, so you cannot make exams. Please ask the admin to add your subjects.
          </p>
        ) : (
          (!id || exam.data) && <ExamBuilder exam={exam.data} basePath={basePath} subjects={mine} />
        )}
      </LoadState>
    </div>
  );
}
