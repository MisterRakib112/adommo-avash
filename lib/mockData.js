// Temporary data for the frontend. Later this is replaced by real API calls.

export const DEMO_USERS = [
  { id: 1, name: "Avash Sir", phone: "01700000001", password: "admin123", role: "admin" },
  { id: 2, name: "Mr. Karim", phone: "01700000002", password: "teacher123", role: "teacher" },
  { id: 3, name: "Rafi Ahmed", phone: "01700000003", password: "student123", role: "student", batch: "hsc26-a" },
  // Extra teachers so the availability feature can be demonstrated with several replies
  { id: 4, name: "Ms. Nusrat", phone: "01700000004", password: "teacher123", role: "teacher" },
  { id: 5, name: "Mr. Hasan", phone: "01700000005", password: "teacher123", role: "teacher" },
  { id: 6, name: "Ms. Farzana", phone: "01700000006", password: "teacher123", role: "teacher" },
];

export const BATCHES = [
  { value: "hsc26-a", label: "HSC 26 - Section A" },
  { value: "hsc26-b", label: "HSC 26 - Section B" },
  { value: "hsc27-a", label: "HSC 27 - Section A" },
  { value: "ssc26-a", label: "SSC 26 - Section A" },
];

export const DASHBOARD_PATH = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
};