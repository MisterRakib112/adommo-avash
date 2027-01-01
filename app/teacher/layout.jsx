import DashboardShell from "@/components/dashboard/DashboardShell";
import ThemeScope from "@/components/dashboard/ThemeScope";
import { ToastProvider } from "@/components/ui";

// These pages only appear after login, so Next.js cannot pre-check them for
// "instant navigation". Opt out of that development check for this section.
export const instant = false;

// Every page under /teacher/... is shown inside the dashboard frame: light until the teacher
// picks dark with the switch in the top bar. Its own ToastProvider keeps toasts inside the themed wrapper.
export default function Layout({ children }) {
  return (
    <ThemeScope fallback="light" data-teacher className="bg-canvas text-ink">
      <ToastProvider>
        <DashboardShell role="teacher">{children}</DashboardShell>
      </ToastProvider>
    </ThemeScope>
  );
}
