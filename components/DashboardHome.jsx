"use client";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Card, Table } from "@/components/ui";
import StatCard from "@/components/StatCard";
import LoadState from "@/components/LoadState";
import { useApi } from "@/lib/useApi";
import { formatTime, DAYS } from "@/lib/time";

// Home page shared by the three dashboards. GET /api/dashboard/ returns the right numbers for each role.
export default function DashboardHome({ role }) {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/dashboard/");

  const columns = [
    { key: "time", header: "Time", render: (c) => `${formatTime(c.startTime)} - ${formatTime(c.endTime)}` },
    { key: "subjectName", header: "Subject" },
    ...(role !== "student" ? [{ key: "batchName", header: "Batch" }] : []),
    ...(role !== "teacher" ? [{ key: "teacherName", header: "Teacher" }] : []),
    { key: "roomName", header: "Room" },
  ];
  const pending = data?.stats.find((s) => s.key === "pendingAvailability")?.value ?? 0;
  const todayLabel = DAYS.find((d) => d.key === data?.today)?.label ?? "Friday";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Welcome, {user?.name}</h1>
        <p className="text-sm text-slate-500">Here is today&apos;s summary.</p>
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        {pending > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm text-amber-800">
              Avash is asking for your availability ({pending} {pending === 1 ? "request" : "requests"} to answer).
            </p>
            <Link href="/teacher/availability" className="text-sm font-semibold text-amber-900 underline">Reply now</Link>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {data?.stats.map((s) => <StatCard key={s.label} label={s.label} value={s.value} />)}
        </div>

        <Card title={`Today's routine (${todayLabel})`}>
          <Table columns={columns} rows={data?.todayClasses ?? []} emptyText={data?.today ? "No classes today" : "Friday: no classes"} />
        </Card>
      </LoadState>
    </div>
  );
}
