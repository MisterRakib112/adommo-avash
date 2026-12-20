"use client";
import { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext(null);

const colors = {
  // The dark theme has light greens and reds, so the text turns dark there
  success: "bg-success text-white in-data-[theme=dark]:text-canvas",
  error: "bg-danger text-white in-data-[theme=dark]:text-canvas",
  info: "bg-ink text-surface",
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x))), 3000);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3140);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div role="status" aria-live="polite" className="fixed bottom-(--toast-bottom,1rem) right-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl px-4 py-3 text-sm font-medium shadow-card transition-[opacity,translate] duration-200 ease-out starting:opacity-0 motion-safe:starting:translate-y-2 ${
              t.leaving ? "opacity-0 duration-[140ms]" : ""
            } ${colors[t.type]}`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// Usage: const toast = useToast();  toast("Saved!", "success");
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}