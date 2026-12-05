import DashboardShell from "@/components/DashboardShell";

// Every page under /admin/... is shown inside the dashboard frame.
export default function Layout({ children }) {
  return <DashboardShell role="admin">{children}</DashboardShell>;
}
