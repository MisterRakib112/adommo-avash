import Spinner from "./Spinner";

const variants = {
  primary: "[background:var(--primary-fill)] text-white shadow-(--primary-shadow)",
  secondary: "bg-surface-2 text-ink",
  outline: "border border-line-strong text-ink",
  ghost: "text-ink",
  danger: "bg-red-700 text-white",
};
const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-4 text-sm",
  lg: "h-13 px-6 text-base",
};

// Shared with links that should look like buttons: <Link className={buttonClass("primary")}>
// The ::before layer is the hover tint (opacity only), so colours never animate.
export function buttonClass(variant = "primary", size = "md", className = "") {
  return `press relative isolate inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold
    disabled:cursor-not-allowed disabled:opacity-50
    before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-current
    before:opacity-0 before:transition-opacity before:duration-(--dur-fast) enabled:hover:before:opacity-10 [a&]:hover:before:opacity-10
    ${variants[variant]} ${sizes[size]} ${className}`;
}

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, className)}
    >
      {loading && <Spinner size={16} />}
      {children}
    </button>
  );
}
