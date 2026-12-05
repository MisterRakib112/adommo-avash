import DashboardShell from "@/components/DashboardShell";

// Every page under /teacher/... is shown inside the dashboard frame.
export default function Layout({ children }) {
  return <DashboardShell role="teacher">{children}</DashboardShell>;
}
