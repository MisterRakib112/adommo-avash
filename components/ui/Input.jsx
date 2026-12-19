import { forwardRef, useId } from "react";

// Shared by Input, Select and Textarea. 16px text on phones stops iOS zooming into the field.
export function fieldClass(error, className = "") {
  return `w-full rounded-xl border bg-surface px-3.5 text-base text-ink outline-none placeholder:text-muted sm:text-sm
    focus:border-accent focus:ring-3 focus:ring-accent/25
    ${error ? "border-danger" : "border-line-strong"} ${className}`;
}

// Label, hint and error with the ids screen readers need
export function Field({ id, label, hint, error, children }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p id={`${id}-hint`} className="text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}

export function describedBy(id, hint, error) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}

const Input = forwardRef(function Input({ label, error, hint, id, className = "", ...props }, ref) {
  const autoId = useId(); // name-based ids collided with the same form kept hidden on another route
  const inputId = id || autoId;
  return (
    <Field id={inputId} label={label} hint={hint} error={error}>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, hint, error)}
        className={fieldClass(error, `h-11 ${className}`)}
        {...props}
      />
    </Field>
  );
});

export default Input;
