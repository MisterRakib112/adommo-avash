"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { formatDateTime } from "@/lib/time";

// Bell icon with the unread count. Click to see the latest notifications.
// Checks for new ones every 60 seconds (later this can become a web push).
export default function NotificationBell() {
  const { data, reload, setData } = useApi("/notifications/");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(reload, 60_000);
    return () => clearInterval(timer);
  }, [reload]);

  async function markAllRead() {
    await api.post("/notifications/read-all/");
    setData((d) => ({ unread: 0, items: d.items.map((n) => ({ ...n, isRead: true })) }));
  }

  const unread = data?.unread ?? 0;

  return (
    <div className="relative">
      <button className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Notifications"
        aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2">
              <p className="text-sm font-semibold">Notifications</p>
              {unread > 0 && (
                <button onClick={markAllRead} className="text-xs font-medium text-indigo-600 hover:underline">Mark all read</button>
              )}
            </div>
            <ul className="max-h-80 overflow-y-auto">
              {(data?.items ?? []).length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">No notifications yet</li>}
              {(data?.items ?? []).map((n) => {
                const body = (
                  <>
                    <p className={`text-sm ${n.isRead ? "text-slate-600" : "font-semibold text-slate-900"}`}>{n.title}</p>
                    {n.body && <p className="text-xs text-slate-500">{n.body}</p>}
                    <p className="mt-0.5 text-[11px] text-slate-400">{formatDateTime(n.createdAt)}</p>
                  </>
                );
                return (
                  <li key={n.id} className={`border-b border-slate-50 ${n.isRead ? "" : "bg-indigo-50/50"}`}>
                    {n.link ? (
                      <Link href={n.link} onClick={() => setOpen(false)} className="block px-4 py-2 hover:bg-slate-50">{body}</Link>
                    ) : (
                      <div className="px-4 py-2">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
