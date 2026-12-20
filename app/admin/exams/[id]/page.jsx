"use client";
import { useParams } from "next/navigation";
import ExamEditor from "@/components/exams/ExamEditor";

// URL: /admin/exams/:id   Edit a draft exam
export default function Page() {
  const { id } = useParams();
  return <ExamEditor id={id} basePath="/admin/exams" />;
}
