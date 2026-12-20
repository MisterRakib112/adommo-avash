"use client";
import { useEffect } from "react";
import { api } from "@/lib/api";

export const STUDY_EVENT = "avash-study"; // detail = { date, studyMinutes, goalMet } of today
const IDLE = 2 * 60_000;
const BEAT = 30; // seconds
export const ACTIVE_EVENT = "avash-active"; // a playing video sends this, because nobody touches the screen then
const INPUTS = [ACTIVE_EVENT, "pointerdown", "pointermove", "keydown", "scroll", "touchmove"];

// Counts the seconds a student is really here: the tab is visible and they did something in the last
// 2 minutes. Sends them every 30 seconds; the server decides how much of it counts.
export default function StudyTracker() {
  useEffect(() => {
    let lastInput = Date.now();
    let seconds = 0; // not saved yet
    let ticks = 0;
    let busy = false;

    async function send() {
      if (busy) return;
      busy = true;
      ticks = 0;
      const sent = seconds;
      try {
        const detail = await api.post("/student/heartbeat/", { seconds: sent }, { signal: AbortSignal.timeout(20_000) });
        seconds -= sent;
        window.dispatchEvent(new CustomEvent(STUDY_EVENT, { detail }));
      } catch {
        // Bad connection: the seconds stay and go with the next one
      }
      busy = false;
    }
    function tick() {
      if (!document.hidden && Date.now() - lastInput < IDLE) seconds = Math.min(60, seconds + 1);
      ticks = seconds ? ticks + 1 : 0;
      if (ticks >= BEAT) send();
    }
    const onInput = () => { lastInput = Date.now(); };
    const onHide = () => document.hidden && seconds >= 5 && send(); // leaving: save what is there

    const id = setInterval(tick, 1000);
    const options = { capture: true, passive: true };
    INPUTS.forEach((name) => window.addEventListener(name, onInput, options));
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(id);
      INPUTS.forEach((name) => window.removeEventListener(name, onInput, options));
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
  return null;
}
