// Landing page copy. All of it comes from the original Adommo Avash landing page:
// no invented numbers, users or testimonials.

export const modules = [
  {
    short: "Routine",
    icon: "calendar",
    title: "Online Routine and Availability",
    points: [
      "Create the daily routine with automatic clash detection",
      "Published routines reach teachers and students with a notification",
      "One availability request goes to all teachers, and the admin sees a live table",
    ],
  },
  {
    short: "Exams",
    icon: "trophy",
    title: "Online Exams and Leaderboards",
    points: [
      "MCQ and CQ exams with timer, random order and auto-submit",
      "Daily, weekly and monthly leaderboards with friends ranking",
      "Private progress graph for every student",
    ],
  },
  {
    short: "AI Checking",
    icon: "sparkles",
    title: "AI-Assisted Script Checking",
    points: [
      "Students upload photos of handwritten CQ answers",
      "AI suggests marks using a rubric and model answer",
      "A teacher approves or corrects the marks before they are final",
    ],
  },
];

// color: the hero accent while this role is selected (EduHero palette)
export const roles = [
  {
    name: "Student",
    icon: "cap",
    color: "#22d3ee",
    text: "Checks the routine, takes exams online, views the leaderboard and tracks progress.",
  },
  {
    name: "Teacher",
    icon: "board",
    color: "#a855f7",
    text: "Sees the routine, replies to availability requests and approves graded scripts.",
  },
  {
    name: "Admin",
    icon: "shield",
    color: "#fbbf24",
    text: "Creates routines, sends availability requests, manages exams and reviews results.",
  },
];

export const problems = [
  {
    icon: "calendar",
    title: "Routine on paper and WhatsApp",
    text: "The daily routine is written on paper, photographed and posted in groups. To find a free teacher, the admin has to call everyone.",
  },
  {
    icon: "clipboard",
    title: "Daily exams are ignored",
    text: "Printed daily exams are not taken seriously, so students score poorly and the center gets little useful data.",
  },
  {
    icon: "coins",
    title: "Script checking is slow and costly",
    text: "Checking about 200 scripts a month costs around 3,000 taka and takes days before students see their marks.",
  },
];

// Example routine from the original landing page. start: minutes after midnight, Dhaka time.
export const routine = [
  { time: "4:00 PM", start: 16 * 60, batch: "HSC 26 - A", subject: "Physics", teacher: "Mr. Rahim" },
  { time: "5:30 PM", start: 17 * 60 + 30, batch: "HSC 27 - B", subject: "ICT", teacher: "Ms. Nila" },
  { time: "7:00 PM", start: 19 * 60, batch: "SSC 26", subject: "Math", teacher: "Mr. Karim" },
];

// Monthly estimate for about 200 scripts with 3 CQ each (taka)
export const cost = { manual: 3000, aiLow: 800, aiHigh: 1600 };
