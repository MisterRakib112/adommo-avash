import { Badge } from "@/components/ui";
import { formatTime } from "@/lib/time";

const STATUS = {
  done: { color: "gray", text: "Finished" },
  now: { color: "green", text: "Now" },
  next: { color: "blue", text: "Next" },
};

// One class in the routine. The API sends the names along with the ids
// (subjectName, batchName, teacherName, roomName), so no lookups are needed.
// viewer = "student" shows the teacher, "teacher" shows the batch, "admin" shows both.
// status = "done" | "now" | "next" | undefined (only used for today)
// clash = true draws a red border (routine builder)
// children = optional buttons (Edit / Delete in the routine builder)
export default function SessionCard({ session, viewer, status, compact = false, clash = false, children }) {
  const who =
    viewer === "teacher" ? session.batchName
      : viewer === "admin" ? `${session.batchName} · ${session.teacherName}`
        : session.teacherName;

  let border = "border-slate-200";
  if (status === "now") border = "border-green-400 ring-1 ring-green-200";
  if (clash) border = "border-red-400 ring-1 ring-red-200";

  return (
    <div className={`rounded-lg border bg-white ${compact ? "p-3" : "p-4"} ${border} ${status === "done" ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <p className={`font-semibold text-slate-900 ${compact ? "text-sm" : ""}`}>{session.subjectName}</p>
        {status && <Badge color={STATUS[status].color}>{STATUS[status].text}</Badge>}
        {clash && <Badge color="red">Clash</Badge>}
      </div>
      <p className={`mt-1 text-slate-600 ${compact ? "text-xs" : "text-sm"}`}>
        {formatTime(session.startTime)} - {formatTime(session.endTime)}
      </p>
      <p className={`text-slate-500 ${compact ? "text-xs" : "text-sm"}`}>
        {who} · {session.roomName}
      </p>
      {children && <div className="mt-2 flex gap-2">{children}</div>}
    </div>
  );
}
