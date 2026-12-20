"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { formatDateTime } from "@/lib/time";

// Bell icon with the unread count. Click to see the latest notifications.
// Checks for new ones every 60 seconds (later this can become a web push).
export default function NotificationBell() {
  const { data, reload, setData } = useApi("/notifications/");
  const [open, setOpen] = useState(false);
  const root = useRef(null);

  useEffect(() => {
    const timer = setInterval(reload, 60_000);
    return () => clearInterval(timer);
  }, [reload]);

  // Escape or a press outside closes the menu. No backdrop, so that press still reaches the page.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onDown = (e) => !root.current?.contains(e.target) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  async function markAllRead() {
    await api.post("/notifications/read-all/");
    setData((d) => ({ unread: 0, items: d.items.map((n) => ({ ...n, isRead: true })) }));
  }

  const unread = data?.unread ?? 0;

  return (
    <div ref={root} className="relative">
      <button className="press relative grid size-11 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-ink" aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && (
          <span aria-hidden="true" className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold tabular-nums text-white in-data-[theme=dark]:text-canvas">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="absolute right-0 z-40 mt-2 w-80 max-w-[90vw] origin-top-right rounded-2xl border border-line bg-surface shadow-card transition-[opacity,scale] duration-150 ease-out starting:opacity-0 motion-safe:starting:scale-95">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
              {unread > 0 && (
                <button onClick={markAllRead} className="text-xs font-semibold text-accent underline-offset-4 hover:underline">Mark all read</button>
              )}
            </div>
            <ul className="max-h-80 overflow-y-auto">
              {(data?.items ?? []).length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">No notifications yet</li>}
              {(data?.items ?? []).map((n) => {
                const body = (
                  <>
                    <p className={`text-sm ${n.isRead ? "text-muted" : "font-semibold text-ink"}`}>{n.title}</p>
                    {n.body && <p className="text-xs text-muted">{n.body}</p>}
                    <p className="mt-0.5 text-[11px] text-muted">{formatDateTime(n.createdAt)}</p>
                  </>
                );
                return (
                  <li key={n.id} className={`border-b border-line last:border-0 ${n.isRead ? "" : "bg-accent/5"}`}>
                    {n.link ? (
                      <Link href={n.link} onClick={() => setOpen(false)} className="block px-4 py-2.5 hover:bg-surface-2">{body}</Link>
                    ) : (
                      <div className="px-4 py-2.5">{body}</div>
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
