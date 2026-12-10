"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

// Loads data from the API.
//   const { data, loading, error, reload, setData } = useApi("/students/");
// - Pass null as the path to load nothing (e.g. while waiting for something else)
// - Call reload() after saving to fetch fresh data
// - setData() changes the shown data without a request (e.g. after a save returned the new row)
export function useApi(path) {
  const [state, setState] = useState({ data: null, loading: Boolean(path), error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!path) return;
    let cancelled = false; // ignore an old answer if the page moved on
    api
      .get(path)
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch((error) => !cancelled && setState((s) => ({ ...s, loading: false, error })));
    return () => {
      cancelled = true;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback((update) => setState((s) => ({ ...s, data: typeof update === "function" ? update(s.data) : update })), []);
  return { ...state, reload, setData };
}
