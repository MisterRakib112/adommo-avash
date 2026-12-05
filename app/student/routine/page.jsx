"use client";
import { useAuth } from "@/context/AuthContext";
import RoutineView from "@/components/routine/RoutineView";
import { formatDateTime } from "@/lib/time";
import { getSessionsForUser, batchName, ROUTINE_META } from "@/lib/routineMock";

// URL: /student/routine
export default function StudentRoutinePage() {
  const { user } = useAuth();
  const sessions = getSessionsForUser(user);
  const published = formatDateTime(ROUTINE_META.publishedAt);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My routine</h1>
        <p className="text-sm text-slate-500">
          {batchName(user?.batch)} · Published {published} (demo data)
        </p>
      </div>
      <RoutineView sessions={sessions} viewer="student" />
    </div>
  );
}
