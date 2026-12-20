// Courses and fees: shared by the website card and the admin page.
// The keys are the values the API uses.
export const KINDS = { course: "Course", model_test: "Model test" };
export const LEVELS = { ssc: "SSC", hsc: "HSC", both: "SSC & HSC" };
export const MODES = { online: "Online", offline: "Offline", both: "Online & offline" };
export const UNITS = { one_time: "one time", per_month: "/ month", full_course: "full course" };

const format = new Intl.NumberFormat("en-IN"); // Bangladeshi grouping: 1,20,000
export const taka = (n) => format.format(n);

// What the admin typed -> a number. Understands ২,৫০০, 2,500 and ৳ 2500. Empty -> null.
// Anything else comes back as text, so the server can answer with its own message.
export function parseTaka(text) {
  const clean = String(text).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[,৳\s]/g, "");
  if (clean === "") return null;
  return /^\d+$/.test(clean) ? Number(clean) : clean;
}
