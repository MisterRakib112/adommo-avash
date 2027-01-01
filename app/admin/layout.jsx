import DashboardShell from "@/components/dashboard/DashboardShell";
import ThemeScope from "@/components/dashboard/ThemeScope";
import { ToastProvider } from "@/components/ui";

// These pages only appear after login, so Next.js cannot pre-check them for
// "instant navigation". Opt out of that development check for this section.
export const instant = false;

// Every page under /admin/... is shown inside the dashboard frame: dark like the landing page
// until the admin picks light with the switch in the top bar.
// Its own ToastProvider keeps toasts inside the themed wrapper.
export default function Layout({ children }) {
  return (
    <ThemeScope fallback="dark" data-admin className="bg-canvas text-ink">
      <ToastProvider>
        <DashboardShell role="admin">{children}</DashboardShell>
      </ToastProvider>
    </ThemeScope>
  );
}
