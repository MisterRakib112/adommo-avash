"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import RoleGuard from "@/components/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import { Badge, Button } from "@/components/ui";
import { NAV, ROLE_LABEL } from "@/lib/navConfig";
import NotificationBell from "@/components/NotificationBell";
import Logo from "@/components/landing/Logo";

// The frame around every dashboard page: sidebar + top bar.
// Used by app/admin/layout.jsx, app/teacher/layout.jsx and app/student/layout.jsx.
// Motion here is CSS only and short (dashboard rule: under ~250ms, no Motion library).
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
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const main = useRef(null);
  const firstPage = useRef(true);

  // New page: fade the content in (150ms, opacity only). Runs before paint, keeps page state.
  useLayoutEffect(() => {
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    main.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  }, [pathname]);

  // Mobile menu: Escape closes it and puts focus back on the menu button
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-line bg-surface md:block">
        <Sidebar role={role} pathname={pathname} />
      </aside>

      {/* Mobile drawer: stays mounted so it can slide out as well as in; inert while closed */}
      <div data-open={menuOpen} inert={!menuOpen} className="group/menu fixed inset-0 z-40 not-data-[open=true]:pointer-events-none md:hidden">
        <div
          className="absolute inset-0 bg-ink/40 opacity-0 transition-opacity duration-[170ms] ease-out group-data-[open=true]/menu:opacity-100 group-data-[open=true]/menu:duration-(--dur-base)"
          onClick={() => setMenuOpen(false)}
        />
        <aside
          aria-label="Menu"
          className="absolute inset-y-0 left-0 w-72 max-w-[85vw] -translate-x-full bg-surface shadow-card transition-[translate,opacity] duration-[170ms] ease-drawer group-data-[open=true]/menu:translate-x-0 group-data-[open=true]/menu:duration-(--dur-base) motion-reduce:translate-x-0 motion-reduce:opacity-0 motion-reduce:group-data-[open=true]/menu:opacity-100"
        >
          <Sidebar role={role} pathname={pathname} onNavigate={() => setMenuOpen(false)} />
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-4 md:px-6">
          <button
            ref={menuButton}
            className="press -ml-2 grid size-11 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-ink md:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="hidden md:block" />

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationBell />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight">{user?.name}</p>
              <Badge color="violet">{ROLE_LABEL[role]}</Badge>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              Log out
            </Button>
          </div>
        </header>

        <main ref={main} className="flex-1 p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function Sidebar({ role, pathname, onNavigate }) {
  return (
    <nav aria-label="Dashboard" className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-line px-5">
        <Logo href={`/${role}`} onClick={onNavigate} />
      </div>
      <ul className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV[role].map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`press relative flex min-h-11 items-center rounded-xl px-3 text-sm font-medium [--press-scale:0.98] ${
                  active
                    ? "bg-accent/10 font-semibold text-accent before:absolute before:inset-y-2.5 before:left-0 before:w-1 before:rounded-full before:bg-accent"
                    : "text-muted hover:bg-surface-2 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-line px-5 py-3 text-xs text-muted">{ROLE_LABEL[role]} dashboard</p>
    </nav>
  );
}
