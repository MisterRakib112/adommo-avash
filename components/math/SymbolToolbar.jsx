"use client";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { SYMBOL_GROUPS, useQuickSymbols } from "@/lib/symbols";

// A row of the user's favourite symbols, plus a drawer with all symbols.
// Clicking a symbol calls onInsert(symbol). The parent puts it into the field that has the cursor.
//
// Buttons use onMouseDown + preventDefault so that clicking them does NOT take the focus
// away from the text field. That way the cursor position is kept.
export default function SymbolToolbar({ onInsert }) {
  const { user } = useAuth();
  const { quick, has, toggle, addCustom, remove, reset } = useQuickSymbols(user.id);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [custom, setCustom] = useState("");

  const keepFocus = (e) => e.preventDefault();

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
      {/* Quick bar */}
      <div className="flex flex-wrap items-center gap-1">
        {quick.map((sym) => (
          <span key={sym.insert} className="relative">
            <SymbolButton sym={sym} onMouseDown={keepFocus} onClick={() => (editing ? remove(sym) : onInsert(sym))} />
            {editing && (
              <span className="pointer-events-none absolute -right-1 -top-1 rounded-full bg-red-600 px-1 text-[10px] leading-4 text-white">×</span>
            )}
          </span>
        ))}
        <button type="button" onMouseDown={keepFocus} onClick={() => setOpen((o) => !o)}
          className="ml-auto rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50" aria-expanded={open}>
          {open ? "Close symbols ▲" : "More symbols ▼"}
        </button>
      </div>

      {/* Drawer (scrolls inside itself so the text fields stay visible) */}
      {open && (
        <div className="mt-2 max-h-56 space-y-3 overflow-y-auto border-t border-slate-200 pt-2 pr-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button type="button" onMouseDown={keepFocus} onClick={() => setEditing((x) => !x)}
              className={`rounded-md px-2 py-1 font-medium ${editing ? "bg-indigo-600 text-white" : "bg-white text-slate-700 ring-1 ring-slate-300"}`}>
              {editing ? "Done customising" : "Customise my quick bar"}
            </button>
            {editing && (
              <>
                <span className="text-slate-500">Click ☆ to add a symbol to your bar, or × on the bar to remove it.</span>
                <button type="button" onClick={reset} className="text-slate-500 underline">Reset to default</button>
              </>
            )}
          </div>

          {editing && (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (custom.trim()) addCustom(custom.trim());
                setCustom("");
              }}
            >
              <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Your own, e.g. sin²θ + cos²θ = 1"
                aria-label="Custom symbol" className="w-64 rounded-md border border-slate-300 px-2 py-1 text-sm" />
              <button type="submit" className="rounded-md bg-slate-800 px-2 py-1 text-xs font-medium text-white">Add to my bar</button>
            </form>
          )}

          {SYMBOL_GROUPS.map((group) => (
            <div key={group.name}>
              <p className="mb-1 text-xs font-semibold text-slate-500">{group.name}</p>
              <div className="flex flex-wrap gap-1">
                {group.symbols.map((sym) => (
                  <span key={group.name + sym.insert} className="relative">
                    <SymbolButton sym={sym} onMouseDown={keepFocus} onClick={() => (editing ? toggle(sym) : onInsert(sym))} />
                    {editing && (
                      <span className="pointer-events-none absolute -right-1 -top-1 text-xs text-amber-500">{has(sym) ? "★" : "☆"}</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SymbolButton({ sym, ...props }) {
  return (
    <button type="button" {...props} title={sym.insert}
      className="min-w-8 rounded-md bg-white px-2 py-1 text-sm text-slate-800 ring-1 ring-slate-200 hover:bg-indigo-50 hover:ring-indigo-300">
      {sym.label}
    </button>
  );
}
