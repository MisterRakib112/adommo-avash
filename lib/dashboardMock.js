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
    { label: "Availability requests", value: 1 },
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

export const TODAY_ROUTINE = [
  { id: 1, time: "9:00 AM - 10:30 AM", subject: "Physics", batch: "HSC 26 - A", teacher: "Mr. Karim", room: "Room 101" },
  { id: 2, time: "11:00 AM - 12:30 PM", subject: "Higher Math", batch: "HSC 26 - B", teacher: "Ms. Nusrat", room: "Room 102" },
  { id: 3, time: "2:00 PM - 3:30 PM", subject: "ICT", batch: "HSC 27 - A", teacher: "Mr. Karim", room: "Lab 1" },
  { id: 4, time: "4:00 PM - 5:30 PM", subject: "Chemistry", batch: "SSC 26 - A", teacher: "Mr. Hasan", room: "Room 101" },
];

export const UNREAD_NOTIFICATIONS = 3;
