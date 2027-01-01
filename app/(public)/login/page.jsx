"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button, Input, Card, useToast } from "@/components/ui";
import { DASHBOARD_PATH } from "@/lib/navConfig";
import AuthShell, { authLink, formError } from "@/components/landing/AuthShell";
import PageTransition from "@/components/landing/PageTransition";

const PHONE_REGEX = /^01[3-9]\d{8}$/; // Bangladesh mobile number

// The demo accounts created by `python manage.py seed_demo`. Keep them in this file:
// exported from a shared module, they would ship in production bundles.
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

  // Next.js keeps visited pages mounted but hidden, so empty the form on leaving the page:
  // the next person on this computer must not find the password here.
  useLayoutEffect(() => () => {
    setPhone("");
    setPassword("");
    setErrors({});
  }, []);

  function validate() {
    const e = {};
    if (!PHONE_REGEX.test(phone)) e.phone = "Enter a valid 11-digit phone number (01XXXXXXXXX)";
    if (password.length < 6) e.password = "Password must be at least 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const result = await login(phone, password);
    setSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }
    toast(`Welcome, ${result.user.name}`, "success");
    router.push(DASHBOARD_PATH[result.user.role]);
  }

  return (
    <PageTransition>
      <AuthShell title="Log in to your account">
        <div className="space-y-4">
        <Card className="p-6 sm:p-8">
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
              <p role="alert" className={formError}>
                {errors.form}
              </p>
            )}
            <Button type="submit" loading={submitting} className="w-full">
              Log in
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-muted">
            New student?{" "}
            <Link href="/register" className={authLink}>
              Create an account
            </Link>
          </p>
        </Card>

        {/* Local development only: production builds drop this block, passwords included */}
        {process.env.NODE_ENV === "development" && (
          <Card title="Demo accounts (testing only)" className="bg-surface/60 p-6 sm:p-8">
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
            <p className="mt-3 text-xs leading-relaxed text-muted">
              More teachers: 01700000004 (Ms. Nusrat), 01700000005 (Mr. Hasan), 01700000006 (Ms. Farzana),
              password teacher123. SSC students: 01700000007, 01700000008 (Bangla), 01700000009 (English), password student123.
            </p>
          </Card>
        )}
        </div>
      </AuthShell>
    </PageTransition>
  );
}