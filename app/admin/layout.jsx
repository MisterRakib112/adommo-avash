import DashboardShell from "@/components/DashboardShell";
import { ToastProvider } from "@/components/ui";

// These pages only appear after login, so Next.js cannot pre-check them for
// "instant navigation". Opt out of that development check for this section.
export const instant = false;

export const viewport = { themeColor: "#0a0620" };

// Every page under /admin/... is shown inside the dashboard frame, in the landing page's dark theme.
// Its own ToastProvider keeps toasts inside the dark wrapper.
export default function Layout({ children }) {
  return (
    <div data-theme="dark" data-admin className="bg-canvas text-ink">
      <ToastProvider>
        <DashboardShell role="admin">{children}</DashboardShell>
      </ToastProvider>
    </div>
  );
}
