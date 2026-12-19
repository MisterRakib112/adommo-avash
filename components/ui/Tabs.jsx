"use client";
import { useState } from "react";

// tabs = [{ key: "daily", label: "Daily", content: <div/> }]
export default function Tabs({ tabs, defaultKey }) {
  const [active, setActive] = useState(defaultKey || tabs[0].key);
  const current = tabs.find((t) => t.key === active);

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--line)]">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className={`min-h-11 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${
              active === t.key
                ? "border-accent text-accent"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="pt-4">{current?.content}</div>
    </div>
  );
}