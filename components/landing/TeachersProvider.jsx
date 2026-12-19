"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const TeachersContext = createContext(null);

// Shares the website's teachers between the navbar link and the "Meet your teachers" section.
// null = still loading, [] = nobody to show (both hide themselves).
export const useTeachers = () => useContext(TeachersContext);

// initial: the list the server fetched, or null when the API was asleep. Then the browser fetches it,
// with no time limit, because the free API server can take a minute to wake up.
export default function TeachersProvider({ initial, children }) {
  const [fetched, setFetched] = useState(null);

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    api
      .get("/public/teachers/", { auth: false })
      .catch(() => [])
      .then((list) => !cancelled && setFetched(list));
    return () => {
      cancelled = true;
    };
  }, [initial]);

  return <TeachersContext value={initial ?? fetched}>{children}</TeachersContext>;
}
