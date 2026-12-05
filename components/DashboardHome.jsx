"use client";
import { useAuth } from "@/context/AuthContext";
import { Card, Table } from "@/components/ui";
import StatCard from "@/components/StatCard";
import { STATS, TODAY_ROUTINE } from "@/lib/dashboardMock";

const columns = [
  { key: "time", header: "Time" },
  { key: "subject", header: "Subject" },
  { key: "batch", header: "Batch" },
  { key: "teacher", header: "Teacher" },
  { key: "room", header: "Room" },
];

// Home page content shared by the three dashboards. Only the numbers differ by role.
export default function DashboardHome({ role }) {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Welcome, {user?.name}</h1>
        <p className="text-sm text-slate-500">Here is today&apos;s summary. (Demo numbers)</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STATS[role].map((s) => (
          <StatCard key={s.label} label={s.label} value={s.value} />
        ))}
      </div>

      <Card title="Today's routine">
        <Table columns={columns} rows={TODAY_ROUTINE} emptyText="No classes today" />
      </Card>
    </div>
  );
}
