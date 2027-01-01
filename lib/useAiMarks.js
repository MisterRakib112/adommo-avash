"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

// Lets the AI work on one CQ paper, step by step. The server keeps every step, so stopping halfway loses nothing.
// onState(paper id, state) gets the new state after each step.
// Returns { ask(paper id, again: true to start from the first photo), running: paper id or null, waiting: true while the limit of the minute is reached, error: { id, message } }
export function useAiMarks(onState) {
  const [running, setRunning] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState(null);
  const open = useRef(true);
  const latest = useRef(onState);
  useEffect(() => {
    latest.current = onState;
  });
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false; // the teacher left the page, so stop using up the free limit
    };
  }, []);

  const ask = useCallback(async (id, again = false) => {
    setRunning(id);
    setError(null);
    try {
      for (let first = true; open.current; first = false) {
        const { wait, ...state } = await api.post(`/cq-review/papers/${id}/ai/`, { again: first && again });
        latest.current(id, state);
        if (state.questionsDone === state.questions) break;
        if (wait) {
          setWaiting(true);
          await new Promise((done) => setTimeout(done, wait * 1000));
          setWaiting(false);
        }
      }
    } catch (err) {
      setError({ id, message: err.message });
    }
    setRunning(null); // also after the teacher left: Next.js keeps the page and shows it again with this state
  }, []);

  return { ask, running, waiting, error };
}
