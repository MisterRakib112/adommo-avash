"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Card } from "@/components/ui";

// Shown for sidebar links whose page is not built yet.
export default function ComingSoon() {
  const pathname = usePathname();
  const role = pathname.split("/")[1]; // "/admin/exams" -> "admin"

  return (
    <Card title="Coming soon">
      <p className="text-sm text-slate-600">
        This page (<code className="rounded bg-slate-100 px-1">{pathname}</code>) is planned but
        not built yet.
      </p>
      <Link href={`/${role}`} className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:underline">
        Back to dashboard
      </Link>
    </Card>
  );
}
