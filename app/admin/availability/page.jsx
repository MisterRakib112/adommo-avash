"use client";
import { useEffect, useState } from "react";
import { Button, Badge, Card, useToast } from "@/components/ui";
import CreateRequestModal from "@/components/availability/CreateRequestModal";
import AvailabilityTable from "@/components/availability/AvailabilityTable";
import LoadState from "@/components/LoadState";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { DAYS, formatDateTime } from "@/lib/time";

// URL: /admin/availability
export default function AdminAvailabilityPage() {
  const toast = useToast();
  const requests = useApi("/availability/requests/");
  const teachers = useApi("/teachers/?active=true");
  const subjects = useApi("/subjects/");
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  // Check for new teacher replies every 15 seconds
  const reloadRequests = requests.reload;
  useEffect(() => {
    const timer = setInterval(reloadRequests, 15_000);
    return () => clearInterval(timer);
  }, [reloadRequests]);

  const list = requests.data ?? []; // the server sends newest first
  const selected = list.find((r) => r.id === selectedId) ?? list[0];
  const teacherCount = teachers.data?.length ?? 0;

  // Throws on error; the modal shows the message
  async function handleCreate(values) {
    const req = await api.post("/availability/requests/", values);
    setShowForm(false);
    setSelectedId(req.id);
    requests.reload();
    toast(`Request sent to ${teacherCount} teachers.`, "success");
  }

  async function handleClose(id) {
    try {
      await api.post(`/availability/requests/${id}/close/`);
      requests.reload();
      toast("Request closed", "info");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Teacher availability</h1>
          <p className="text-sm text-slate-500">Ask all teachers at once and see who is free. Replies appear automatically.</p>
        </div>
        <Button onClick={() => setShowForm(true)}>+ New request</Button>
      </div>

      <LoadState loading={requests.loading || teachers.loading} error={requests.error || teachers.error} onRetry={requests.reload}>
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          {/* Request list */}
          <div className="space-y-2">
            {list.length === 0 && <p className="text-sm text-slate-500">No requests yet.</p>}
            {list.map((r) => (
              <button key={r.id} onClick={() => setSelectedId(r.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selected?.id === r.id ? "border-indigo-400 bg-indigo-50" : "border-slate-200 bg-white hover:bg-slate-50"
                }`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{r.title}</p>
                  <Badge color={r.status === "open" ? "blue" : "gray"}>{r.status === "open" ? "Open" : "Closed"}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {r.responses.length}/{teacherCount} replied · {r.responses.filter((x) => x.status === "free").length} free
                </p>
              </button>
            ))}
          </div>

          {/* Selected request */}
          {selected && (
            <Card title={selected.title}
              action={selected.status === "open" && (
                <Button size="sm" variant="outline" onClick={() => handleClose(selected.id)}>Close request</Button>
              )}>
              <div className="mb-4 space-y-1 text-sm text-slate-600">
                <p>
                  Days: {DAYS.filter((d) => selected.days.includes(d.key)).map((d) => d.label).join(", ")}
                  {selected.subjectName && ` · Subject: ${selected.subjectName}`}
                </p>
                {selected.note && <p>Note: {selected.note}</p>}
                <p className="text-xs text-slate-400">
                  Sent {formatDateTime(selected.createdAt)} · {selected.responses.length} of {teacherCount} teachers replied
                </p>
              </div>
              <AvailabilityTable request={selected} teachers={teachers.data ?? []} />
            </Card>
          )}
        </div>
      </LoadState>

      {showForm && (
        <CreateRequestModal open subjects={subjects.data ?? []} onClose={() => setShowForm(false)} onCreate={handleCreate} />
      )}
    </div>
  );
}
