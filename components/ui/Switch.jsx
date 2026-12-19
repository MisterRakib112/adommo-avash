// On/off switch for settings that take effect at once. label is required: it is the button's name.
// The "on" colour is a layer that fades and the thumb moves with translate, so nothing repaints.
export default function Switch({ checked, onChange, label, className = "", ...props }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      {...props}
      className={`group inline-flex min-h-11 items-center gap-3 rounded-xl text-left text-sm font-medium text-ink
        disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <span
        aria-hidden="true"
        className="relative h-7 w-12 shrink-0 overflow-hidden rounded-full bg-line-strong
          before:absolute before:inset-0 before:bg-accent before:opacity-0 before:transition-opacity before:duration-(--dur-fast)
          group-aria-checked:before:opacity-100"
      >
        <span className="absolute left-1 top-1 size-5 rounded-full bg-white shadow-sm transition-[translate] duration-(--dur-fast) ease-out group-aria-checked:translate-x-5 motion-reduce:transition-none" />
      </span>
      <span>{label}</span>
    </button>
  );
}
