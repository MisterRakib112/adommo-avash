// FAKE availability data for the demo.
// AVAILABILITY_REQUEST  = Avash asks "who is free?"
// AVAILABILITY_RESPONSE = one teacher's answer (free / not_free) + note
// AVAILABILITY_SLOT     = the times a free teacher picked (kept inside the response as `slots`)

export const INITIAL_REQUESTS = [
  {
    id: 1,
    title: "Extra Physics revision class for HSC 26",
    note: "Board exam is close. I need one more teacher for a 1.5 hour revision class.",
    days: ["sun", "mon", "tue"],
    subject: "Physics",
    createdBy: 1,
    createdAt: "2026-12-05T08:30:00",
    status: "open",
  },
  {
    id: 2,
    title: "Cover class on Saturday",
    note: "Mr. Hasan is on leave.",
    days: ["sat"],
    subject: "",
    createdBy: 1,
    createdAt: "2026-12-01T10:00:00",
    status: "closed",
  },
];

// One response per teacher per request (unique constraint on request_id + teacher_id).
// Teacher 2 (Mr. Karim, the demo teacher) has NOT replied to request 1, so you can test replying.
export const INITIAL_RESPONSES = [
  {
    id: 1, requestId: 1, teacherId: 4, status: "free", note: "Prefer afternoon.",
    respondedAt: "2026-12-05T09:05:00",
    slots: [
      { day: "sun", wholeDay: false, startTime: "12:00", endTime: "15:00" },
      { day: "mon", wholeDay: true },
    ],
  },
  {
    id: 2, requestId: 1, teacherId: 5, status: "not_free", note: "Family program this week.",
    respondedAt: "2026-12-05T09:12:00", slots: [],
  },
  {
    id: 3, requestId: 2, teacherId: 2, status: "free", note: "",
    respondedAt: "2026-12-01T10:20:00",
    slots: [{ day: "sat", wholeDay: false, startTime: "15:00", endTime: "18:30" }],
  },
  {
    id: 4, requestId: 2, teacherId: 4, status: "not_free", note: "",
    respondedAt: "2026-12-01T11:00:00", slots: [],
  },
];
