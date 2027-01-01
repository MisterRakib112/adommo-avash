"use client";
import { useAuth } from "@/context/AuthContext";
import RoutineView from "@/components/routine/RoutineView";
import LoadState from "@/components/shared/LoadState";
import { useApi } from "@/lib/useApi";
import { formatDateTime } from "@/lib/time";

// URL: /student/routine
// GET /api/routine/published/ returns only the PUBLISHED routine, already filtered for this user.
export default function Page() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/routine/published/");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My routine</h1>
        {data && (
          <p className="text-sm text-muted">
            {user?.batchName} · {data.publishedAt ? `Published ${formatDateTime(data.publishedAt)}` : "Not published yet"}
          </p>
        )}
      </div>
      <LoadState loading={loading} error={error} onRetry={reload}>
        <RoutineView sessions={data?.sessions ?? []} viewer="student" />
      </LoadState>
    </div>
  );
}
