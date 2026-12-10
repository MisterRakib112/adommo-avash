// Small constants for the frontend. All real data now comes from the backend API.

// Where each role lands after logging in
export const DASHBOARD_PATH = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
};

// The demo accounts created by `python manage.py seed_demo` (shown on the login page)
export const DEMO_ACCOUNTS = [
  { label: "Admin", phone: "01700000001", password: "admin123" },
  { label: "Teacher", phone: "01700000002", password: "teacher123" },
  { label: "Student", phone: "01700000003", password: "student123" },
];
