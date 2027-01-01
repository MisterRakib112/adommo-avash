import DashboardShell from "@/components/dashboard/DashboardShell";
import StudyTracker from "@/components/student/StudyTracker";
import { ToastProvider } from "@/components/ui";

// These pages only appear after login, so Next.js cannot pre-check them for
// "instant navigation". Opt out of that development check for this section.
export const instant = false;

// cover: lets the bottom tab bar read the phone's safe area
export const viewport = { viewportFit: "cover", themeColor: "#0a0620" };

// Every page under /student/... is shown inside the dashboard frame, in the dark theme.
// Its own ToastProvider keeps toasts inside the dark wrapper.
export default function Layout({ children }) {
  return (
    <div
      data-theme="dark"
      data-student
      className="bg-canvas pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] text-ink"
    >
      <ToastProvider>
        <DashboardShell role="student">
          <StudyTracker />
          {children}
        </DashboardShell>
      </ToastProvider>
    </div>
  );
}
