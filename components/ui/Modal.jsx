"use client";
import { useEffect, useId, useRef } from "react";

const widths = { md: "max-w-md", lg: "max-w-2xl", xl: "max-w-4xl" };

// size = "md" (default), "lg" for long forms, "xl" for a form with a preview beside it
export default function Modal({ open, onClose, title, children, footer, size = "md" }) {
  const titleId = useId();
  const panel = useRef(null);
  const pressedOutside = useRef(false); // selecting text and letting go outside must not close the form
  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // The keyboard starts in the dialog, and goes back to where it was after closing
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    if (!panel.current.contains(before)) panel.current.focus();
    return () => before?.focus();
  }, [open]);

  // focus() does nothing on a hidden or disabled field, so this stops at the last one that takes it
  const focusLast = () =>
    [...panel.current.querySelectorAll("a[href], button, input, select, textarea, [tabindex='0']")]
      .reverse()
      .find((el) => { el.focus(); return document.activeElement === el; });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-(--brand-bg)/55 p-4 transition-opacity duration-200 ease-out starting:opacity-0"
      onMouseDown={(e) => { pressedOutside.current = e.target === e.currentTarget; }}
      onClick={() => pressedOutside.current && onClose()}
    >
      {/* Tab and Shift+Tab that leave the dialog land on these two, which send them back in */}
      <span tabIndex={0} onFocus={focusLast} />
      <div
        ref={panel}
        tabIndex={-1}
        className={`max-h-[90vh] w-full ${widths[size]} overflow-y-auto rounded-2xl border border-line bg-surface p-6 text-ink shadow-card outline-none transition-[opacity,scale] duration-200 ease-out starting:opacity-0 motion-safe:starting:scale-97`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id={titleId} className="text-lg font-semibold text-ink">{title}</h2>
          <button onClick={onClose} className="press -m-2 grid size-10 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink" aria-label="Close">
            ✕
          </button>
        </div>
        <div>{children}</div>
        {footer && <div className="mt-5 flex justify-end gap-2">{footer}</div>}
      </div>
      <span tabIndex={0} onFocus={() => panel.current.focus()} />
    </div>
  );
}