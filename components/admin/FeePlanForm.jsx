"use client";
import { useId, useRef, useState } from "react";
import { Button, Input, Modal, Switch, Textarea } from "@/components/ui";
import { describedBy, Field, fieldClass } from "@/components/ui/Input";
import FeeCard from "@/components/landing/FeeCard";
import Icon from "@/components/landing/Icon";
import { api, fieldErrors } from "@/lib/api";
import { parseTaka, taka } from "@/lib/fees";

const DESCRIPTION_MAX = 160;
const MAX_LINES = 6;

// "Add" and "Edit" on the "Courses & fees" tab, with a live preview of the website card
export default function FeePlanForm({ plan, onClose, onSaved }) {
  const [values, setValues] = useState(() => ({
    kind: plan.kind ?? "",
    title: plan.title ?? "",
    level: plan.level ?? "",
    mode: plan.mode ?? "",
    price: plan.price ? taka(plan.price) : "",
    priceUnit: plan.priceUnit ?? "",
    regularPrice: plan.regularPrice ? taka(plan.regularPrice) : "",
    duration: plan.duration ?? "",
    description: plan.description ?? "",
    features: plan.features?.length ? plan.features : [""],
    isPopular: plan.isPopular ?? false,
    isVisible: plan.isVisible ?? true,
  }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const form = useRef(null);
  const addLine = useRef(null);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined })); // answered, so stop showing its old problem
    setFormError("");
  };
  const field = (name) => ({ value: values[name], error: errors[name], onChange: (e) => set(name, e.target.value) });
  const choice = (name) => ({ value: values[name], error: errors[name], onChange: (value) => set(name, value) });
  const lines = values.features;
  const price = parseTaka(values.price);
  const regularPrice = parseTaka(values.regularPrice);

  async function save() {
    setSaving(true);
    setErrors({});
    setFormError("");
    try {
      const body = { ...values, price, regularPrice };
      onSaved(plan.id ? await api.patch(`/fees/${plan.id}/`, body) : await api.post("/fees/", body));
    } catch (err) {
      const fields = fieldErrors(err);
      const some = Object.keys(fields).length > 0;
      setErrors(fields);
      setFormError(some ? "Please check the fields marked in red." : err.message);
      setSaving(false);
      // The form is long: show the first problem
      if (some) requestAnimationFrame(() => form.current?.querySelector("[data-invalid], [aria-invalid]")?.scrollIntoView({ block: "center" }));
    }
  }

  return (
    <Modal open onClose={onClose} title={plan.id ? `Edit: ${plan.title}` : "Add a course or model test"} size="xl"
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={save} loading={saving}>{plan.id ? "Save changes" : "Add to the list"}</Button>
      </>}>
      <div className="grid gap-6 md:grid-cols-[1fr_300px]">
        <div ref={form} className="min-w-0 space-y-5">
          <Choices big label="What is it?" hint="Example: a 6-month class is a course. A set of practice exams is a model test." {...choice("kind")}
            options={[{ value: "course", text: "Course", icon: "board" }, { value: "model_test", text: "Model test", icon: "clipboard" }]} />
          <Input label="Name" maxLength={80} hint="Example: HSC Full Course" {...field("title")} />
          <Choices label="For which students?" hint="Example: choose Both if SSC and HSC students can join." {...choice("level")}
            options={[{ value: "ssc", text: "SSC" }, { value: "hsc", text: "HSC" }, { value: "both", text: "Both" }]} />
          <Choices label="Class type" hint="Example: choose Offline for classes at the coaching center." {...choice("mode")}
            options={[{ value: "online", text: "Online" }, { value: "offline", text: "Offline" }, { value: "both", text: "Both" }]} />
          <TakaInput label="Price in taka" hint="Example: 2500 or ২,৫০০" {...field("price")} onTidy={(text) => set("price", text)} />
          <Choices label="Price is" hint="Example: choose Per month if students pay every month." {...choice("priceUnit")}
            options={[{ value: "one_time", text: "One time" }, { value: "per_month", text: "Per month" }, { value: "full_course", text: "Full course" }]} />
          <TakaInput label="Regular price (optional)" hint="Fill this only to show a discount. Example: 3000. It is shown crossed out when it is higher than the price."
            {...field("regularPrice")} onTidy={(text) => set("regularPrice", text)} />
          <Input label="Duration (optional)" maxLength={40} hint="Example: 6 months, or 20 tests" {...field("duration")} />
          <div>
            <Textarea label="Short description (optional)" rows={3} maxLength={DESCRIPTION_MAX} hint="Example: Full syllabus with weekly exams, for HSC 2027 students." {...field("description")} />
            <p className="mt-1 text-right text-xs tabular-nums text-muted">{values.description.length} / {DESCRIPTION_MAX}</p>
          </div>

          <fieldset data-invalid={errors.features ? "" : undefined}>
            <legend className="text-sm font-medium">What&rsquo;s included (optional)</legend>
            <p className="mt-1 text-xs text-muted">One thing per line. Example: 3 live classes every week</p>
            <div className="mt-2 space-y-2">
              {lines.map((line, i) => (
                <div key={i} className="flex gap-2">
                  <div className="min-w-0 flex-1">
                    <Input aria-label={`Line ${i + 1}`} maxLength={80} value={line} autoFocus={i > 0 && line === ""}
                      onChange={(e) => set("features", lines.map((l, j) => (j === i ? e.target.value : l)))} />
                  </div>
                  <button type="button" aria-label={`Remove line ${i + 1}`} className="press grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-danger"
                    onClick={() => {
                      set("features", lines.length > 1 ? lines.filter((_, j) => j !== i) : [""]);
                      requestAnimationFrame(() => addLine.current?.focus()); // the pressed button is gone
                    }}>
                    ✕
                  </button>
                </div>
              ))}
            </div>
            {errors.features && <p className="mt-1.5 text-xs font-medium text-danger">{errors.features}</p>}
            {lines.length < MAX_LINES
              ? <button ref={addLine} type="button" className="mt-1 min-h-11 text-sm font-medium text-accent hover:underline" onClick={() => set("features", [...lines, ""])}>+ Add a line</button>
              : <p className="mt-2 text-xs text-muted">That is the most: {MAX_LINES} lines.</p>}
          </fieldset>

          <div className="space-y-1">
            <Switch checked={values.isPopular} onChange={(on) => set("isPopular", on)} label="Mark as Popular" />
            <p className="text-xs text-muted">Example: turn this on for the one course most students choose. It gets a glowing border.</p>
          </div>
          <div className="space-y-1">
            <Switch checked={values.isVisible} onChange={(on) => set("isVisible", on)} label="Show on website" />
            <p className="text-xs text-muted">Example: turn this off while you are still writing it.</p>
          </div>
          {formError && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{formError}</p>}
        </div>

        <div>
          <div className="md:sticky md:top-0">
            <p className="mb-2 text-sm font-medium">How it looks on the website</p>
            {/* inert: pressing "Enroll now" here must not leave the form */}
            <div data-theme="dark" inert className="rounded-3xl bg-canvas p-5">
              <FeeCard {...values} title={values.title || "Name"} price={Number(price) || 0} regularPrice={Number(regularPrice) || 0} features={lines.filter((l) => l.trim())} />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// One question answered with buttons. Real radio buttons underneath, so arrow keys work.
function Choices({ label, hint, error, options, value, onChange, big = false }) {
  const name = useId();
  return (
    <fieldset data-invalid={error ? "" : undefined} aria-describedby={`${name}-note`}>
      <legend className="text-sm font-medium">{label}</legend>
      <div className={`mt-1.5 gap-2 ${big ? "grid grid-cols-2" : "flex flex-wrap"}`}>
        {options.map((o) => (
          <label key={o.value} className={`press relative flex cursor-pointer items-center justify-center rounded-xl border border-line-strong font-medium
            has-checked:border-accent has-checked:bg-accent/10 has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent
            ${big ? "min-h-24 flex-col gap-2 p-3 text-base" : "min-h-11 px-4 text-sm"}`}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.icon && <Icon name={o.icon} size={26} />}
            {o.text}
          </label>
        ))}
      </div>
      <p id={`${name}-note`} className={`mt-1.5 text-xs ${error ? "font-medium text-danger" : "text-muted"}`}>{error || hint}</p>
    </fieldset>
  );
}

// A price with ৳ in front. Bangla digits and commas are fine; leaving the field shows it as 2,500.
function TakaInput({ label, hint, error, value, onChange, onTidy }) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <div className="relative">
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-muted">৳</span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={onChange}
          onBlur={() => {
            const n = parseTaka(value);
            if (typeof n === "number") onTidy(taka(n));
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={fieldClass(error, "h-11 pl-8!")}
        />
      </div>
    </Field>
  );
}
