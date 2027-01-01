// Sidebar menu for each role. Add a link here and it appears in the sidebar.
// Pages that are not built yet open the "Coming soon" page automatically.

export const NAV = {
  admin: [
    { label: "Dashboard", href: "/admin", icon: "home" },
    { label: "Routine builder", href: "/admin/routine", icon: "calendar" },
    { label: "Teacher availability", href: "/admin/availability", icon: "clock" },
    { label: "Question bank", href: "/admin/questions", icon: "book" },
    { label: "Exams", href: "/admin/exams", icon: "clipboard" },
    { label: "Videos", href: "/admin/videos", icon: "video" },
    { label: "Student questions", href: "/admin/doubts", icon: "ask" },
    { label: "CQ review", href: "/admin/cq-review", icon: "pencil" },
    { label: "Leaderboard", href: "/admin/leaderboard", icon: "trophy" },
    { label: "Students", href: "/admin/students", icon: "user" },
    { label: "Teachers", href: "/admin/teachers", icon: "board" },
    { label: "Batches & subjects", href: "/admin/batches", icon: "users" },
    { label: "Website", href: "/admin/website", icon: "globe" },
  ],
  teacher: [
    { label: "Dashboard", href: "/teacher" },
    { label: "My routine", href: "/teacher/routine" },
    { label: "Availability requests", href: "/teacher/availability" },
    { label: "Student questions", href: "/teacher/doubts" },
    { label: "Question bank", href: "/teacher/questions" },
    { label: "Exams", href: "/teacher/exams" },
    { label: "CQ review", href: "/teacher/cq-review" },
    { label: "Leaderboard", href: "/teacher/leaderboard" },
  ],
  student: [
    // tab = also on the bottom bar of phones, with this short name. The rest go under "More".
    { label: "Home", href: "/student", icon: "home", tab: "Home" },
    { label: "My routine", href: "/student/routine", icon: "calendar", tab: "Routine" },
    { label: "Practice", href: "/student/practice", icon: "pencil", tab: "Practice" },
    { label: "Exams", href: "/student/exams", icon: "clipboard", tab: "Exams" },
    { label: "Results", href: "/student/results", icon: "chart" },
    { label: "Focus timer", href: "/student/focus", icon: "clock" },
    { label: "Videos", href: "/student/videos", icon: "video" },
    { label: "Mistake book", href: "/student/mistakes", icon: "book" },
    { label: "Leaderboard", href: "/student/leaderboard", icon: "trophy" },
    { label: "Ask a teacher", href: "/student/ask", icon: "ask" },
    { label: "Profile", href: "/student/profile", icon: "user" },
  ],
};

export const ROLE_LABEL = {
  admin: "Admin",
  teacher: "Teacher",
  student: "Student",
};

// Where each role lands after logging in
export const DASHBOARD_PATH = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
};
