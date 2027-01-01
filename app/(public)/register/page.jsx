"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button, Input, Select, Card, useToast } from "@/components/ui";
import { DASHBOARD_PATH } from "@/lib/navConfig";
import { fieldErrors } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import AuthShell, { authLink, formError } from "@/components/landing/AuthShell";
import PageTransition from "@/components/landing/PageTransition";

const PHONE_REGEX = /^01[3-9]\d{8}$/;
const EMPTY_FORM = { name: "", phone: "", batch: "", password: "", confirm: "" };

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const batches = useApi("/batches/"); // public list, no login needed

  useEffect(() => {
    if (!loading && user) router.replace(DASHBOARD_PATH[user.role]);
  }, [user, loading, router]);

  // Next.js keeps visited pages mounted but hidden, so empty the form on leaving the page:
  // the next person on this computer must not find the password here.
  useLayoutEffect(() => () => {
    setForm(EMPTY_FORM);
    setErrors({});
  }, []);

  // One handler for all fields: <input name="phone"> updates form.phone
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function validate() {
    const e = {};
    if (form.name.trim().length < 3) e.name = "Enter your full name";
    if (!PHONE_REGEX.test(form.phone)) e.phone = "Enter a valid 11-digit phone number (01XXXXXXXXX)";
    if (!form.batch) e.batch = "Select your batch";
    if (form.password.length < 6) e.password = "Password must be at least 6 characters";
    if (form.confirm !== form.password) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const result = await register({
      name: form.name.trim(),
      phone: form.phone,
      batch: Number(form.batch),
      password: form.password,
    });
    setSubmitting(false);
    if (!result.ok) {
      // Show the server's message under the right field (e.g. "already registered" under phone)
      setErrors({ form: result.error, ...fieldErrors({ fields: result.fields }) });
      return;
    }
    toast("Account created. Welcome!", "success");
    router.push(DASHBOARD_PATH.student);
  }

  return (
    <PageTransition>
      <AuthShell title="Create your student account">
        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input label="Full name" name="name" value={form.name} onChange={handleChange} error={errors.name} />
            <Input
              label="Phone number"
              name="phone"
              type="tel"
              inputMode="numeric"
              placeholder="01XXXXXXXXX"
              value={form.phone}
              onChange={handleChange}
              error={errors.phone}
            />
            <Select
              label="Batch / Section"
              name="batch"
              placeholder={batches.loading ? "Loading batches..." : "Select your batch"}
              options={(batches.data ?? []).map((b) => ({ value: String(b.id), label: b.name }))}
              value={form.batch}
              onChange={handleChange}
              error={errors.batch}
            />
            <Input
              label="Password"
              name="password"
              type="password"
              hint="At least 6 characters, not an easy one like 123456"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
            />
            <Input
              label="Confirm password"
              name="confirm"
              type="password"
              value={form.confirm}
              onChange={handleChange}
              error={errors.confirm}
            />
            {errors.form && (
              <p role="alert" className={formError}>
                {errors.form}
              </p>
            )}
            <Button type="submit" loading={submitting} className="w-full">
              Create account
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-muted">
            Already registered?{" "}
            <Link href="/login" className={authLink}>
              Log in
            </Link>
          </p>
        </Card>
      </AuthShell>
    </PageTransition>
  );
}