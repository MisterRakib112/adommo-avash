import Link from "next/link";
import { Container } from "@/components/ui";
import Logo from "./Logo";

const groups = [
  {
    title: "Product",
    links: [
      { label: "Problems we solve", href: "/#problems" },
      { label: "Three modules", href: "/#features" },
      { label: "Roles", href: "/#roles" },
      { label: "Cost", href: "/#cost" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Login", href: "/login" },
      { label: "Register as a student", href: "/register" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <Container className="grid gap-10 py-12 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            Coaching Center Management System: routines, online exams, leaderboards and AI-assisted script checking.
          </p>
        </div>
        {groups.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <h2 className="text-sm font-semibold">{g.title}</h2>
            <ul className="mt-3 space-y-1">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="-mx-1 inline-flex min-h-10 items-center px-1 text-sm text-muted hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <Container className="border-t border-line py-6 text-sm text-muted">
        © Adommo Avash
      </Container>
    </footer>
  );
}
