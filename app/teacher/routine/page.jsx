"use client";
import { useAuth } from "@/context/AuthContext";
import RoutineView from "@/components/routine/RoutineView";
import { formatDateTime } from "@/lib/time";
import { getSessionsForUser, ROUTINE_META } from "@/lib/routineMock";

// URL: /teacher/routine
export default function TeacherRoutinePage() {
  const { user } = useAuth();
  const sessions = getSessionsForUser(user);
  const published = formatDateTime(ROUTINE_META.publishedAt);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My routine</h1>
        <p className="text-sm text-slate-500">
          {sessions.length} classes this week · Published {published} (demo data)
        </p>
      </div>
      <RoutineView sessions={sessions} viewer="teacher" />
    </div>
  );
}
