"use client";
import ExamBuilder from "@/components/exams/ExamBuilder";
import LoadState from "@/components/LoadState";
import { useApi } from "@/lib/useApi";

// URL: /admin/exams/new
export default function NewExamPage() {
  const subjects = useApi("/subjects/");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">New exam</h1>
      <LoadState loading={subjects.loading} error={subjects.error} onRetry={subjects.reload}>
        <ExamBuilder exam={null} basePath="/admin/exams" subjects={subjects.data ?? []} />
      </LoadState>
    </div>
  );
}
