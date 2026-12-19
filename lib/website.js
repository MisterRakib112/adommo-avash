import { cacheLife } from "next/cache";
import { API_URL } from "@/lib/api";

// Long on purpose: an expired page would make a visitor wait for the API
const YEAR = 60 * 60 * 24 * 365;

// Next.js keeps both this list and the finished page for this long, one after the other, so a change
// in the admin panel shows up after at most twice this: the "about 5 minutes" the admin is told.
const REFRESH = 150; // seconds

// Server only. The teachers the admin turned on.
// Returns null when the API cannot be reached; the browser then asks by itself (TeachersProvider).
export async function getTeachers() {
  "use cache";
  try {
    const res = await fetch(`${API_URL}/public/teachers/`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`Teachers API answered ${res.status}`);
    const teachers = await res.json();
    cacheLife({ stale: 300, revalidate: REFRESH, expire: YEAR });
    return teachers;
  } catch (err) {
    // On the live site a failed refresh must throw: Next.js then keeps serving the last good page.
    // Returning null there would hide the teachers every time the free API server is asleep.
    if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") throw err;
    cacheLife({ stale: 300, revalidate: 30, expire: YEAR });
    return null;
  }
}
