"use client";
import { useState } from "react";
import { Badge } from "@/components/ui";
import { DAYS, formatDateTime, formatSlot } from "@/lib/time";

// The admin's table: one row per teacher, one column per requested day.
// - request:  one request from GET /api/availability/requests/ (its `responses` hold every reply)
// - teachers: from GET /api/teachers/
export default function AvailabilityTable({ request, teachers: allTeachers }) {
  const [onlySubject, setOnlySubject] = useState(false);

  const active = allTeachers.filter((t) => t.isActive);
  const teachers = onlySubject && request.subject ? active.filter((t) => t.subjects.includes(request.subject)) : active;
  const days = DAYS.filter((d) => request.days.includes(d.key));

  return (
    <div className="space-y-3">
      {request.subject && (
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={onlySubject} onChange={(e) => setOnlySubject(e.target.checked)} />
          Only show {request.subjectName} teachers
        </label>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Teacher</th>
              {days.map((d) => <th key={d.key} className="px-4 py-3 font-medium">{d.label}</th>)}
              <th className="px-4 py-3 font-medium">Note</th>
            </tr>
          </thead>
          <tbody>
            {teachers.map((t) => {
              const response = request.responses.find((r) => r.teacher === t.id);
              return (
                <tr key={t.id} className="border-t border-slate-100 align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.subjectNames.join(", ")}</p>
                    <div className="mt-1">
                      {!response && <Badge color="gray">No reply</Badge>}
                      {response?.status === "free" && <Badge color="green">Free</Badge>}
                      {response?.status === "not_free" && <Badge color="red">Not free</Badge>}
                    </div>
                  </td>
                  {days.map((d) => (
                    <td key={d.key} className="px-4 py-3">
                      <DayCell response={response} day={d.key} />
                    </td>
                  ))}
                  <td className="px-4 py-3 text-slate-600">
                    {response?.note || <span className="text-slate-400">-</span>}
                    {response && (
                      <p className="mt-1 text-xs text-slate-400">Replied {formatDateTime(response.respondedAt)}</p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DayCell({ response, day }) {
  if (!response) return <span className="text-slate-400">Waiting...</span>;
  if (response.status === "not_free") return <span className="text-red-600">Not free</span>;
  const slots = response.slots.filter((s) => s.day === day);
  if (slots.length === 0) return <span className="text-slate-400">Not free</span>;
  return (
    <div className="space-y-1">
      {slots.map((s, i) => (
        <span key={i} className="block w-fit rounded-md bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
          {formatSlot(s)}
        </span>
      ))}
    </div>
  );
}
