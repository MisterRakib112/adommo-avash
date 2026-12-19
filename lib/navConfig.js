// Sidebar menu for each role. Add a link here and it appears in the sidebar.
// Pages that are not built yet open the "Coming soon" page automatically.

export const NAV = {
  admin: [
    { label: "Dashboard", href: "/admin" },
    { label: "Routine builder", href: "/admin/routine" },
    { label: "Teacher availability", href: "/admin/availability" },
    { label: "Question bank", href: "/admin/questions" },
    { label: "Exams", href: "/admin/exams" },
    { label: "CQ review", href: "/admin/cq-review" },
    { label: "Leaderboard", href: "/admin/leaderboard" },
    { label: "Students", href: "/admin/students" },
    { label: "Teachers", href: "/admin/teachers" },
    { label: "Batches & subjects", href: "/admin/batches" },
    { label: "Website", href: "/admin/website" },
  ],
  teacher: [
    { label: "Dashboard", href: "/teacher" },
    { label: "My routine", href: "/teacher/routine" },
    { label: "Availability requests", href: "/teacher/availability" },
    { label: "Question bank", href: "/teacher/questions" },
    { label: "Exams", href: "/teacher/exams" },
    { label: "CQ review", href: "/teacher/cq-review" },
    { label: "Leaderboard", href: "/teacher/leaderboard" },
  ],
  student: [
    { label: "Dashboard", href: "/student" },
    { label: "My routine", href: "/student/routine" },
    { label: "Exams", href: "/student/exams" },
    { label: "Results", href: "/student/results" },
    { label: "Leaderboard", href: "/student/leaderboard" },
    { label: "My progress", href: "/student/progress" },
    { label: "Friends", href: "/student/friends" },
  ],
};

export const ROLE_LABEL = {
  admin: "Admin",
  teacher: "Teacher",
  student: "Student",
};
