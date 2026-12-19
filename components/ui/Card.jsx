// interactive: for cards that are links or buttons (press + hover lift)
export default function Card({ title, action, children, className = "", interactive = false }) {
  return (
    <div
      className={`rounded-2xl border border-line bg-surface p-5 text-ink shadow-card
        ${interactive ? "press lift cursor-pointer [--press-scale:0.985]" : ""} ${className}`}
    >
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-semibold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}
