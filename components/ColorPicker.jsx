"use client";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import Icon from "@/components/landing/Icon";
import { useDismiss } from "@/lib/useDismiss";

// One click recolours the whole site: data-color on <html> picks a palette from "Colour themes" in
// app/globals.css. The choice lives in localStorage, and the script in app/layout.tsx applies it before
// the first paint. A new theme needs its name here and its line there.
const COLORS = ["violet", "pink", "red", "orange", "gold", "lime", "green", "teal", "sky", "blue"];
const KEY = "color-theme"; // app/layout.tsx reads the same key

function subscribe(listener) {
  const watcher = new MutationObserver(listener);
  watcher.observe(document.documentElement, { attributeFilter: ["data-color"] });
  return () => watcher.disconnect();
}

export function useColor() {
  return useSyncExternalStore(subscribe, () => document.documentElement.dataset.color ?? "violet", () => "violet");
}

function pick(color) {
  document.documentElement.dataset.color = color;
  try {
    localStorage.setItem(KEY, color);
  } catch {}
}

export function ColorSwatches() {
  const current = useColor();
  return (
    <div role="group" aria-label="Color theme" className="grid grid-cols-5 gap-1">
      {COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => pick(color)}
          aria-pressed={color === current}
          className="press flex flex-col items-center gap-1.5 rounded-xl py-2 text-xs font-medium capitalize text-muted hover:bg-surface-2 hover:text-ink aria-pressed:bg-surface-2 aria-pressed:text-ink"
        >
          {/* data-color on the dot: it shows that theme's own colour, whatever the page uses */}
          <span data-color={color} className="grid size-8 place-items-center rounded-full bg-violet text-(--brand-bg)">
            {color === current && <Icon name="check" size={18} />}
          </span>
          {color}
        </button>
      ))}
    </div>
  );
}

// The palette button and its menu, for the navbar and the dashboard top bar
export function ColorButton() {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useDismiss(root, open, setOpen);

  // Development only: React's Strict Mode clears the attribute that the script in app/layout.tsx set
  useLayoutEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) document.documentElement.dataset.color = saved;
    } catch {}
  }, []);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Change color theme"
        title="Change color theme"
        className="press grid size-11 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-ink"
      >
        <Icon name="palette" size={20} />
      </button>
      {open && (
        // Phones: the width of the screen, under the top bar. The button is too far left for a menu of its own width.
        <div className="absolute right-0 z-40 mt-2 w-80 origin-top-right rounded-2xl border border-line bg-surface p-3 shadow-card transition-[opacity,scale] duration-150 ease-out starting:opacity-0 motion-safe:starting:scale-95 max-sm:fixed max-sm:inset-x-4 max-sm:top-16 max-sm:w-auto">
          <ColorSwatches />
        </div>
      )}
    </div>
  );
}
