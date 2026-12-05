"use client";
import { useAuth } from "@/context/AuthContext";
import { Card, Table } from "@/components/ui";
import StatCard from "@/components/StatCard";
import { STATS } from "@/lib/dashboardMock";
import { teacherName, roomName, batchName } from "@/lib/routineMock";
import { getSessionsForUser } from "@/lib/routineStore";
import { todayKey, formatTime, byStartTime } from "@/lib/time";

const columns = [
  { key: "time", header: "Time", render: (c) => `${formatTime(c.startTime)} - ${formatTime(c.endTime)}` },
  { key: "subject", header: "Subject" },
  { key: "batch", header: "Batch", render: (c) => batchName(c.batchId) },
  { key: "teacher", header: "Teacher", render: (c) => teacherName(c.teacherId) },
  { key: "room", header: "Room", render: (c) => roomName(c.roomId) },
];

// Home page content shared by the three dashboards. Only the numbers differ by role.
export default function DashboardHome({ role }) {
  const { user } = useAuth();
  const today = todayKey();
  const todayClasses = getSessionsForUser(user).filter((c) => c.day === today).sort(byStartTime);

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
        <Table columns={columns} rows={todayClasses} emptyText="No classes today" />
      </Card>
    </div>
  );
}
