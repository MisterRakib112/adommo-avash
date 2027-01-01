"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Spinner } from "@/components/ui";
import { DASHBOARD_PATH } from "@/lib/navConfig";

// Wrap any protected page:  <RoleGuard role="admin"> ... </RoleGuard>
// - not logged in      -> goes to /login
// - wrong role         -> goes to that user's own dashboard
export default function RoleGuard({ role, children }) {
  const { user, loading, offline } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (role && user.role !== role) router.replace(DASHBOARD_PATH[user.role]);
  }, [user, loading, role, router]);

  if (loading || !user || (role && user.role !== role)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <Spinner className="text-accent" size={32} />
        {loading && offline && (
          <p role="status" className="text-sm text-muted">
            Cannot reach the server. Trying again...{" "}
            <Link href="/login" className="font-semibold text-accent underline-offset-4 hover:underline">Log in again</Link>
          </p>
        )}
      </div>
    );
  }
  return children;
}