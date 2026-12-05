"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Spinner } from "@/components/ui";
import { DASHBOARD_PATH } from "@/lib/mockData";

// Wrap any protected page:  <RoleGuard role="admin"> ... </RoleGuard>
// - not logged in      -> goes to /login
// - wrong role         -> goes to that user's own dashboard
export default function RoleGuard({ role, children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (role && user.role !== role) router.replace(DASHBOARD_PATH[user.role]);
  }, [user, loading, role, router]);

  if (loading || !user || (role && user.role !== role)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="text-indigo-600" size={32} />
      </div>
    );
  }
  return children;
}