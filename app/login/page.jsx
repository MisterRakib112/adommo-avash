"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button, Input, Card, useToast } from "@/components/ui";
import { DASHBOARD_PATH } from "@/lib/mockData";

const PHONE_REGEX = /^01[3-9]\d{8}$/; // Bangladesh mobile number

const DEMO_ACCOUNTS = [
  { label: "Admin", phone: "01700000001", password: "admin123" },
  { label: "Teacher", phone: "01700000002", password: "teacher123" },
  { label: "Student", phone: "01700000003", password: "student123" },
];

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Already logged in? Go straight to the dashboard.
  useEffect(() => {
    if (!loading && user) router.replace(DASHBOARD_PATH[user.role]);
  }, [user, loading, router]);

  function validate() {
    const e = {};
    if (!PHONE_REGEX.test(phone)) e.phone = "Enter a valid 11-digit phone number (01XXXXXXXXX)";
    if (password.length < 6) e.password = "Password must be at least 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const result = login(phone, password);
    setSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }
    toast(`Welcome, ${result.user.name}`, "success");
    router.push(DASHBOARD_PATH[result.user.role]);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-indigo-600">Adommo Avash</h1>
          <p className="text-sm text-slate-500">Log in to your account</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Phone number"
              name="phone"
              type="tel"
              inputMode="numeric"
              placeholder="01XXXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={errors.phone}
            />
            <Input
              label="Password"
              name="password"
              type="password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />
            {errors.form && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{errors.form}</p>
            )}
            <Button type="submit" loading={submitting} className="w-full">
              Log in
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-600">
            New student?{" "}
            <Link href="/register" className="font-medium text-indigo-600 hover:underline">
              Create an account
            </Link>
          </p>
        </Card>

        <Card title="Demo accounts (testing only)">
          <div className="flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <Button
                key={a.label}
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  setPhone(a.phone);
                  setPassword(a.password);
                  setErrors({});
                }}
              >
                Fill {a.label}
              </Button>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            More teachers: 01700000004 (Ms. Nusrat), 01700000005 (Mr. Hasan), 01700000006 (Ms. Farzana).
            Password: teacher123
          </p>
        </Card>
      </div>
    </main>
  );
}