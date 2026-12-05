import DashboardShell from "@/components/DashboardShell";

// Every page under /student/... is shown inside the dashboard frame.
export default function Layout({ children }) {
  return <DashboardShell role="student">{children}</DashboardShell>;
}
