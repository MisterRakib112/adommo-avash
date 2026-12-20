"use client";
import { useSyncExternalStore } from "react";

const TICK = 30_000;
const subscribe = (cb) => {
  const id = setInterval(cb, TICK);
  return () => clearInterval(id);
};
const now = () => Math.floor(Date.now() / TICK) * TICK;

// The time in milliseconds, refreshed every 30 seconds. null on the server, which has no
// clock for the visitor; the browser fills it in after hydration.
export const useNow = () => useSyncExternalStore(subscribe, now, () => null);
