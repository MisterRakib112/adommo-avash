import { forwardRef, useId } from "react";
import { Field, fieldClass, describedBy } from "./Input";

// options = [{ value: "a", label: "Option A" }]
const Select = forwardRef(function Select(
  { label, error, hint, options = [], placeholder, id, className = "", ...props },
  ref
) {
  const autoId = useId(); // name-based ids collided with the same form kept hidden on another route
  const selectId = id || autoId;
  return (
    <Field id={selectId} label={label} hint={hint} error={error}>
      <select
        ref={ref}
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(selectId, hint, error)}
        className={fieldClass(error, `h-11 ${className}`)}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
});

export default Select;
