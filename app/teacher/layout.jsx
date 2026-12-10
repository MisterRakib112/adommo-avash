import DashboardShell from "@/components/DashboardShell";

// These pages only appear after login, so Next.js cannot pre-check them for
// "instant navigation". Opt out of that development check for this section.
export const instant = false;

// Every page under /teacher/... is shown inside the dashboard frame.
export default function Layout({ children }) {
  return <DashboardShell role="teacher">{children}</DashboardShell>;
}
