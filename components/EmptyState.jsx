import Link from "next/link";
import Icon from "@/components/landing/Icon";
import { buttonClass } from "@/components/ui";

// Shown where there is nothing to show yet: an icon, one friendly sentence and an optional button.
//   <EmptyState icon="calendar" text="No more classes today" action={{ href: "/student/routine", label: "My routine" }} />
export default function EmptyState({ icon, text, action }) {
  return (
    <div className="flex flex-col items-center gap-3 px-2 py-6 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-surface-2 text-accent"><Icon name={icon} /></span>
      <p className="max-w-xs text-sm text-muted">{text}</p>
      {action && <Link href={action.href} className={buttonClass("outline", "md")}>{action.label}</Link>}
    </div>
  );
}
