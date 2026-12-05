// FAKE numbers for the dashboard home pages. Replaced by API data later.

export const STATS = {
  admin: [
    { label: "Students", value: 312 },
    { label: "Teachers", value: 14 },
    { label: "Classes today", value: 18 },
    { label: "CQ scripts to review", value: 27 },
  ],
  teacher: [
    { label: "My classes today", value: 3 },
    { label: "Availability replies needed", key: "pendingAvailability" }, // value is calculated
    { label: "CQ scripts to review", value: 9 },
    { label: "Exams this week", value: 2 },
  ],
  student: [
    { label: "Classes today", value: 2 },
    { label: "Upcoming exams", value: 3 },
    { label: "Last exam score", value: "42/50" },
    { label: "Weekly rank", value: "#7" },
  ],
};

export const UNREAD_NOTIFICATIONS = 3;
