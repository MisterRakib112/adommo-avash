"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button, Input, Select, Card, useToast } from "@/components/ui";
import { BATCHES, DASHBOARD_PATH } from "@/lib/mockData";

const PHONE_REGEX = /^01[3-9]\d{8}$/;

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    batch: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace(DASHBOARD_PATH[user.role]);
  }, [user, loading, router]);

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

  function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const result = register({
      name: form.name.trim(),
      phone: form.phone,
      batch: form.batch,
      password: form.password,
    });
    setSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }
    toast("Account created. Welcome!", "success");
    router.push(DASHBOARD_PATH.student);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-indigo-600">Adommo Avash</h1>
          <p className="text-sm text-slate-500">Create your student account</p>
        </div>

        <Card>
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
              placeholder="Select your batch"
              options={BATCHES}
              value={form.batch}
              onChange={handleChange}
              error={errors.batch}
            />
            <Input
              label="Password"
              name="password"
              type="password"
              hint="At least 6 characters"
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
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{errors.form}</p>
            )}
            <Button type="submit" loading={submitting} className="w-full">
              Create account
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-600">
            Already registered?{" "}
            <Link href="/login" className="font-medium text-indigo-600 hover:underline">
              Log in
            </Link>
          </p>
        </Card>
      </div>
    </main>
  );
}