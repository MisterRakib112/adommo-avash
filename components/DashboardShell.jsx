"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import RoleGuard from "@/components/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import { Badge, Button } from "@/components/ui";
import { NAV, ROLE_LABEL } from "@/lib/navConfig";
import { UNREAD_NOTIFICATIONS } from "@/lib/dashboardMock";

// The frame around every dashboard page: sidebar + top bar.
// Used by app/admin/layout.jsx, app/teacher/layout.jsx and app/student/layout.jsx.
export default function DashboardShell({ role, children }) {
  return (
    <RoleGuard role={role}>
      <Shell role={role}>{children}</Shell>
    </RoleGuard>
  );
}

function Shell({ role, children }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar (hidden on small screens) */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:block">
        <Sidebar role={role} />
      </aside>

      {/* Mobile slide-in sidebar */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-white shadow-xl">
            <Sidebar role={role} onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
          </button>
          <div className="hidden md:block" />

          <div className="flex items-center gap-3">
            <button className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Notifications">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.7 21a2 2 0 0 1-3.4 0" />
              </svg>
              {UNREAD_NOTIFICATIONS > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {UNREAD_NOTIFICATIONS}
                </span>
              )}
            </button>
            <div className="text-right">
              <p className="text-sm font-medium leading-tight">{user?.name}</p>
              <Badge color="blue">{ROLE_LABEL[role]}</Badge>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              Log out
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

function Sidebar({ role, onNavigate }) {
  const pathname = usePathname();

  return (
    <nav className="flex h-full flex-col">
      <div className="border-b border-slate-200 px-5 py-4">
        <Link href={`/${role}`} className="text-lg font-bold text-indigo-600" onClick={onNavigate}>
          Adommo Avash
        </Link>
      </div>
      <ul className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV[role].map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                className={`block rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
