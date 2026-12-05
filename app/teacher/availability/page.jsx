"use client";
import { useState } from "react";
import { Badge, Card, useToast } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import ResponseForm from "@/components/availability/ResponseForm";
import { useAvailability, getResponse, saveResponse, formatSlot } from "@/lib/availabilityStore";
import { getSessionsForUser } from "@/lib/routineStore";
import { DAYS, formatDateTime } from "@/lib/time";

// URL: /teacher/availability
export default function TeacherAvailabilityPage() {
  const { user } = useAuth();
  const toast = useToast();
  const data = useAvailability();
  const [editingId, setEditingId] = useState(null);
  const myClasses = getSessionsForUser(user);

  // Open requests first, newest first
  const requests = [...data.requests].sort(
    (a, b) => (a.status === b.status ? new Date(b.createdAt) - new Date(a.createdAt) : a.status === "open" ? -1 : 1)
  );

  function handleSubmit(requestId, values) {
    saveResponse(requestId, user.id, values);
    setEditingId(null);
    toast("Reply sent to Avash", "success");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Availability requests</h1>
        <p className="text-sm text-slate-500">Tell Avash when you are free for extra classes.</p>
      </div>

      {requests.length === 0 && <p className="text-sm text-slate-500">No requests yet.</p>}

      {requests.map((r) => {
        const mine = getResponse(data, r.id, user.id);
        const open = r.status === "open";
        // Show the form for open requests without a reply, or when the teacher clicks "Change reply"
        const showForm = open && (!mine || editingId === r.id);
        return (
          <Card
            key={r.id}
            title={r.title}
            action={
              !open ? <Badge color="gray">Closed</Badge>
                : !mine ? <Badge color="yellow">Reply needed</Badge>
                : <Badge color="green">Replied</Badge>
            }
          >
            <div className="mb-4 space-y-1 text-sm text-slate-600">
              <p>
                Days: {DAYS.filter((d) => r.days.includes(d.key)).map((d) => d.label).join(", ")}
                {r.subject && ` · Subject: ${r.subject}`}
              </p>
              {r.note && <p>{r.note}</p>}
              <p className="text-xs text-slate-400">Sent {formatDateTime(r.createdAt)}</p>
            </div>

            {showForm ? (
              <ResponseForm request={r} existing={mine} myClasses={myClasses}
                onSubmit={(values) => handleSubmit(r.id, values)} />
            ) : mine ? (
              <div className="rounded-lg bg-slate-50 p-3 text-sm">
                <p className="font-medium">
                  Your reply: {mine.status === "free" ? "Free" : "Not free"}
                </p>
                {mine.slots.map((s, i) => (
                  <p key={i} className="text-slate-600">
                    {DAYS.find((d) => d.key === s.day).label}: {formatSlot(s)}
                  </p>
                ))}
                {mine.note && <p className="text-slate-500">Note: {mine.note}</p>}
                {open && (
                  <button onClick={() => setEditingId(r.id)} className="mt-2 text-sm font-medium text-indigo-600 hover:underline">
                    Change reply
                  </button>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">You did not reply before it closed.</p>
            )}
          </Card>
        );
      })}
    </div>
  );
}
