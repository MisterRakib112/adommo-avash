import { forwardRef, useId } from "react";
import { Field, fieldClass, describedBy } from "./Input";

// Same look as Input, for longer text
const Textarea = forwardRef(function Textarea({ label, error, hint, id, rows = 3, className = "", ...props }, ref) {
  const autoId = useId(); // name-based ids collided with the same form kept hidden on another route
  const textareaId = id || autoId;
  return (
    <Field id={textareaId} label={label} hint={hint} error={error}>
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(textareaId, hint, error)}
        className={fieldClass(error, `py-2.5 ${className}`)}
        {...props}
      />
    </Field>
  );
});

export default Textarea;
