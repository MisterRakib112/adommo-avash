"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const WebsiteContext = createContext({ teachers: null, fees: null });

// What the admin manages on /admin/website, shared between the navbar links and the sections.
// null = still loading, [] = nothing to show (the link and the section both hide).
export const useTeachers = () => useContext(WebsiteContext).teachers;
export const useFees = () => useContext(WebsiteContext).fees;

// initial: the list the server fetched, or null when the API was asleep. Then the browser fetches it,
// with no time limit, because the free API server can take a minute to wake up.
function useList(initial, path) {
  const [fetched, setFetched] = useState(null);

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    api
      .get(path, { auth: false })
      .catch(() => [])
      .then((list) => !cancelled && setFetched(list));
    return () => {
      cancelled = true;
    };
  }, [initial, path]);

  return initial ?? fetched;
}

export default function WebsiteProvider({ teachers, fees, children }) {
  const value = { teachers: useList(teachers, "/public/teachers/"), fees: useList(fees, "/public/fees/") };
  return <WebsiteContext value={value}>{children}</WebsiteContext>;
}
