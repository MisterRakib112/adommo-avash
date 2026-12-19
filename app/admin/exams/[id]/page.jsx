"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import ExamBuilder from "@/components/exams/ExamBuilder";
import LoadState from "@/components/LoadState";
import { useApi } from "@/lib/useApi";

// URL: /admin/exams/:id   Edit a draft exam
export default function EditExamPage() {
  const { id } = useParams();
  const exam = useApi(`/exams/${id}/`);
  const subjects = useApi("/subjects/");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Edit exam</h1>
      <LoadState loading={exam.loading || subjects.loading} error={exam.error || subjects.error} onRetry={exam.reload}>
        {exam.data?.status === "published" ? (
          <p className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
            This exam is published, so it cannot be changed. <Link href="/admin/exams" className="font-semibold underline">Back to exams</Link>
          </p>
        ) : (
          exam.data && <ExamBuilder exam={exam.data} basePath="/admin/exams" subjects={subjects.data ?? []} />
        )}
      </LoadState>
    </div>
  );
}
