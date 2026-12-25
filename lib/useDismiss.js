"use client";
import { useEffect } from "react";

// Escape or a press outside closes a menu. No backdrop, so that press still reaches the page.
// root = ref of the box around the button and its menu; the button comes first in it.
export function useDismiss(root, open, setOpen) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector("button").focus();
    };
    const onDown = (e) => !root.current?.contains(e.target) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [root, open, setOpen]);
}
