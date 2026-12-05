"use client";
import { useState } from "react";

// tabs = [{ key: "daily", label: "Daily", content: <div/> }]
export default function Tabs({ tabs, defaultKey }) {
  const [active, setActive] = useState(defaultKey || tabs[0].key);
  const current = tabs.find((t) => t.key === active);

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className={`whitespace-nowrap px-4 py-2 text-sm font-medium transition ${
              active === t.key
                ? "border-b-2 border-indigo-600 text-indigo-600"
                : "text-slate-500 hover:text-slate-800"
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