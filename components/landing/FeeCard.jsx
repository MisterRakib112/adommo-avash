import Link from "next/link";
import { Badge, buttonClass } from "@/components/ui";
import { LEVELS, MODES, taka, UNITS } from "@/lib/fees";
import Icon from "./Icon";

// One course or model test. No Motion in here: the admin form shows it as a live preview, and
// dashboards do not load Motion. The website passes a counting number as `amount`.
export default function FeeCard({ title, level, mode, price, regularPrice, priceUnit, duration, description, features, isPopular, amount }) {
  return (
    <div className={`press lift relative isolate h-full rounded-3xl ${isPopular ? "fee-popular" : ""}`}>
      <article className="flex h-full flex-col rounded-3xl border border-line bg-surface p-6 text-ink shadow-card">
        <div className="flex flex-wrap gap-1.5">
          {isPopular && <Badge color="yellow">Popular</Badge>}
          {level && <Badge color="violet">{LEVELS[level]}</Badge>}
          {mode && <Badge color="blue">{MODES[mode]}</Badge>}
        </div>
        <h4 className="mt-4 text-xl font-bold wrap-break-word">{title}</h4>

        <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
          <span className="text-4xl font-extrabold tabular-nums">৳{amount ?? taka(price)}</span>
          {priceUnit && <span className="text-muted">{UNITS[priceUnit]}</span>}
        </p>
        {regularPrice > price && (
          <p className="mt-1 text-muted">
            <span className="sr-only">Regular price </span>
            <del className="tabular-nums">৳{taka(regularPrice)}</del>
          </p>
        )}
        {duration && <p className="mt-2 text-sm font-semibold wrap-break-word">{duration}</p>}
        {description && <p className="mt-3 text-sm leading-relaxed text-muted wrap-break-word">{description}</p>}

        {features.length > 0 && (
          <ul className="mt-5 space-y-2.5 text-sm">
            {features.map((line, i) => (
              <li key={i} className="flex gap-2.5">
                <Icon name="check" size={18} className="mt-px shrink-0 text-success" />
                <span className="min-w-0 wrap-break-word">{line}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto pt-6">
          <Link href="/register" className={buttonClass(isPopular ? "primary" : "outline", "md", "w-full")}>
            Enroll now<span className="sr-only">: {title}</span>
          </Link>
        </div>
      </article>
    </div>
  );
}
