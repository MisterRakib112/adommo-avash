"use client";
import { useSyncExternalStore } from "react";

const subscribe = (cb) => {
  const id = setInterval(cb, 1000);
  document.addEventListener("visibilitychange", cb); // browsers slow the timers of hidden tabs, so catch up at once
  return () => {
    clearInterval(id);
    document.removeEventListener("visibilitychange", cb);
  };
};
const now = () => Math.floor(Date.now() / 1000) * 1000;

// Whole seconds until a moment, refreshed every second, never below 0. null on the server.
// offset = server time minus the time of this phone, so a wrong phone clock does not matter.
export function useSecondsLeft(iso, offset) {
  const ms = useSyncExternalStore(subscribe, now, () => null);
  return ms === null ? null : Math.max(0, Math.ceil((Date.parse(iso) - offset - ms) / 1000));
}

// 75 -> "1:15"   3700 -> "1:01:40"
export function formatCountdown(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const pad = (n) => String(n).padStart(2, "0");
  return `${h ? `${h}:${pad(m)}` : m}:${pad(seconds % 60)}`;
}
