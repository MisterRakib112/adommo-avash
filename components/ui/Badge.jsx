// Colour names kept from the old kit so existing pages keep working.
const colors = {
  gray: "bg-ink/8 text-muted",
  green: "bg-success/12 text-success",
  red: "bg-danger/12 text-danger",
  yellow: "bg-warning/12 text-warning",
  blue: "bg-info/12 text-info",
  violet: "bg-accent/12 text-accent",
};

export default function Badge({ color = "gray", children, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${colors[color]} ${className}`}>
      {children}
    </span>
  );
}
