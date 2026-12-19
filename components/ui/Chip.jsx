// A selectable pill (filters, track switches). The selected fill is a ::before layer that fades,
// so the state change is a smooth opacity transition, never a colour animation.
// Pass role="tab" inside a tablist; otherwise it acts as a toggle button.
export default function Chip({ selected = false, className = "", children, ...props }) {
  const state = props.role === "tab" ? { "aria-selected": selected } : { "aria-pressed": selected };
  return (
    <button
      type="button"
      {...state}
      {...props}
      data-selected={selected || undefined}
      className={`press relative isolate inline-flex min-h-11 items-center gap-2 rounded-2xl border border-line px-4 py-2
        text-sm font-medium text-ink
        before:pointer-events-none before:absolute before:-inset-px before:-z-10 before:rounded-[inherit]
        before:bg-accent/15 before:shadow-[inset_0_0_0_1px_var(--accent)] before:opacity-0
        before:transition-opacity before:duration-(--dur-fast)
        not-data-selected:hover:before:opacity-40 data-selected:before:opacity-100 ${className}`}
    >
      {children}
    </button>
  );
}
