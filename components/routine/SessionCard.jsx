import { Badge } from "@/components/ui";
import { formatTime } from "@/lib/time";
import { teacherName, roomName, batchName } from "@/lib/routineMock";

const STATUS = {
  done: { color: "gray", text: "Finished" },
  now: { color: "green", text: "Now" },
  next: { color: "blue", text: "Next" },
};

// One class in the routine.
// viewer = "student" shows the teacher; viewer = "teacher" shows the batch.
// status = "done" | "now" | "next" | undefined (only used for today)
export default function SessionCard({ session, viewer, status, compact = false }) {
  const who = viewer === "teacher" ? batchName(session.batchId) : teacherName(session.teacherId);

  return (
    <div
      className={`rounded-lg border bg-white ${compact ? "p-3" : "p-4"} ${
        status === "now" ? "border-green-400 ring-1 ring-green-200" : "border-slate-200"
      } ${status === "done" ? "opacity-60" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`font-semibold text-slate-900 ${compact ? "text-sm" : ""}`}>{session.subject}</p>
        {status && <Badge color={STATUS[status].color}>{STATUS[status].text}</Badge>}
      </div>
      <p className={`mt-1 text-slate-600 ${compact ? "text-xs" : "text-sm"}`}>
        {formatTime(session.startTime)} - {formatTime(session.endTime)}
      </p>
      <p className={`text-slate-500 ${compact ? "text-xs" : "text-sm"}`}>
        {who} · {roomName(session.roomId)}
      </p>
    </div>
  );
}
