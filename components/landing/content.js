// Landing page copy, written for students. No invented numbers, users or testimonials.

// soon: not built yet, shown with a "Coming soon" badge
export const modules = [
  {
    short: "Routine",
    icon: "calendar",
    title: "Your routine, always up to date",
    soon: false,
    points: [
      "See today's classes with Now and Next labels, plus the teacher and room",
      "Get a notification as soon as the routine changes",
      "Switch between today and the full week in one tap",
    ],
  },
  {
    short: "Exams",
    icon: "trophy",
    title: "Online exams that show where you stand",
    soon: true,
    points: [
      "Take daily, weekly and monthly MCQ exams on your phone, with a timer",
      "See your score and the correct answers as soon as the exam ends",
      "Climb the batch leaderboard and compare with your friends",
    ],
  },
  {
    short: "Progress",
    icon: "chart",
    title: "Watch your marks grow",
    soon: true,
    points: [
      "A private graph of your marks over time, subject by subject",
      "Spot the subjects where your marks are dropping, before the board exam",
      "Only you can see your progress",
    ],
  },
  {
    short: "Script checking",
    icon: "sparkles",
    title: "Faster marks on your CQ answers",
    soon: true,
    points: [
      "Upload a photo of your handwritten CQ answer from your phone",
      "AI suggests marks first, then your teacher checks and approves every mark",
      "See marks for each part (a, b, c and d), so you know what to fix",
    ],
  },
];

// color: the hero accent while this role is selected (EduHero palette)
export const roles = [
  {
    name: "Student",
    icon: "cap",
    color: "#22d3ee",
    text: "Check today's classes or the full week, with the teacher and room for each one.",
  },
  {
    name: "Teacher",
    icon: "board",
    color: "#a855f7",
    text: "See your classes and share when you are free. AI-assisted CQ checking is coming soon.",
  },
  {
    name: "Admin",
    icon: "shield",
    color: "#fbbf24",
    text: "Create the routine, ask teachers when they are free, and manage exams.",
  },
];

export const problems = [
  {
    icon: "calendar",
    title: "The routine changed and nobody told you",
    text: "Class times get posted as a photo in a WhatsApp group and buried under other messages. You find out at the classroom door.",
  },
  {
    icon: "trophy",
    title: "You never know where you stand",
    text: "Paper exams come back days later with only a number. No ranking, and no idea which subject pulled your marks down.",
  },
  {
    icon: "clipboard",
    title: "Waiting days for your CQ marks",
    text: "Handwritten scripts pile up on the teacher's desk, so feedback arrives after you have already moved on.",
  },
];

// Example routine from the original landing page. start: minutes after midnight, Dhaka time.
export const routine = [
  { time: "4:00 PM", start: 16 * 60, batch: "HSC 26 - A", subject: "Physics", teacher: "Mr. Rahim" },
  { time: "5:30 PM", start: 17 * 60 + 30, batch: "HSC 27 - B", subject: "ICT", teacher: "Ms. Nila" },
  { time: "7:00 PM", start: 19 * 60, batch: "SSC 26", subject: "Math", teacher: "Mr. Karim" },
];

// The coaching center's monthly estimate for about 200 scripts with 3 CQ each (taka), not student fees
export const cost = { manual: 3000, aiLow: 800, aiHigh: 1600 };
