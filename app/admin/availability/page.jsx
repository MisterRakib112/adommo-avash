"use client";
import { useState } from "react";
import { Button, Badge, Card, useToast } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import CreateRequestModal from "@/components/availability/CreateRequestModal";
import AvailabilityTable from "@/components/availability/AvailabilityTable";
import { useAvailability, createRequest, closeRequest } from "@/lib/availabilityStore";
import { DAYS, formatDateTime } from "@/lib/time";
import { TEACHERS } from "@/lib/routineMock";

// URL: /admin/availability
export default function AdminAvailabilityPage() {
  const { user } = useAuth();
  const toast = useToast();
  const data = useAvailability(); // updates live when a teacher replies
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  // Newest first. Compare as dates: comparing the text would mix up local and UTC times.
  const requests = [...data.requests].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const selected = requests.find((r) => r.id === selectedId) ?? requests[0];
  const replies = (r) => data.responses.filter((x) => x.requestId === r.id);

  function handleCreate(values) {
    const req = createRequest(values, user.id);
    setShowForm(false);
    setSelectedId(req.id);
    // Demo only: the backend will send a push notification to each teacher
    toast(`Request sent to ${TEACHERS.length} teachers (demo).`, "success");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Teacher availability</h1>
          <p className="text-sm text-slate-500">Ask all teachers at once and see who is free.</p>
        </div>
        <Button onClick={() => setShowForm(true)}>+ New request</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Request list */}
        <div className="space-y-2">
          {requests.length === 0 && <p className="text-sm text-slate-500">No requests yet.</p>}
          {requests.map((r) => {
            const free = replies(r).filter((x) => x.status === "free").length;
            return (
              <button key={r.id} onClick={() => setSelectedId(r.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selected?.id === r.id ? "border-indigo-400 bg-indigo-50" : "border-slate-200 bg-white hover:bg-slate-50"
                }`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{r.title}</p>
                  <Badge color={r.status === "open" ? "blue" : "gray"}>{r.status === "open" ? "Open" : "Closed"}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {replies(r).length}/{TEACHERS.length} replied · {free} free
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected request */}
        {selected && (
          <Card
            title={selected.title}
            action={selected.status === "open" && (
              <Button size="sm" variant="outline" onClick={() => { closeRequest(selected.id); toast("Request closed", "info"); }}>
                Close request
              </Button>
            )}
          >
            <div className="mb-4 space-y-1 text-sm text-slate-600">
              <p>
                Days: {DAYS.filter((d) => selected.days.includes(d.key)).map((d) => d.label).join(", ")}
                {selected.subject && ` · Subject: ${selected.subject}`}
              </p>
              {selected.note && <p>Note: {selected.note}</p>}
              <p className="text-xs text-slate-400">
                Sent {formatDateTime(selected.createdAt)} · {replies(selected).length} of {TEACHERS.length} teachers replied
              </p>
            </div>
            <AvailabilityTable request={selected} data={data} />
          </Card>
        )}
      </div>

      {showForm && <CreateRequestModal open onClose={() => setShowForm(false)} onCreate={handleCreate} />}
    </div>
  );
}
