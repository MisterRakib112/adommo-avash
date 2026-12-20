"use client";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui";
import Icon from "./Icon";

// "Mr. Karim Uddin" -> "KU". Titles (Mr., Md., Dr.) are skipped.
function initials(name) {
  const words = name.trim().split(/\s+/);
  const real = words.filter((w) => !w.endsWith("."));
  const use = real.length ? real : words;
  return [use[0], use.length > 1 ? use.at(-1) : ""].map((w) => Array.from(w)[0] ?? "").join("").toUpperCase();
}

// Round photo. The initials sit underneath, so a missing, slow or broken photo still looks finished.
export function TeacherPhoto({ name, src, className = "" }) {
  const [broken, setBroken] = useState(null); // the src that failed
  return (
    <span className={`relative grid aspect-square shrink-0 place-items-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#0e7490,var(--brand-purple)_55%,#be185d)] font-bold text-white ${className}`}>
      <span aria-hidden={Boolean(src)}>{initials(name)}</span>
      {src && src !== broken && (
        // eslint-disable-next-line @next/next/no-img-element -- already a small 480px WebP from our API
        <img src={src} alt={name} width={480} height={480} loading="lazy" decoding="async" onError={() => setBroken(src)} className="absolute inset-0 size-full object-cover" />
      )}
    </span>
  );
}

// The website card: the person first, then their details in the same place on hover, click or tap. The parent
// keeps `open`, so only one card shows its details. A teacher with no details gets a plain card.
// No Motion in here: the admin page shows it as a live preview, and dashboards do not load Motion.
// The transition, ring and lift are CSS (.teacher-* in globals.css). Only spans, as a button allows no <h3> or <p>.
export default function TeacherCard({ name, subjects, designation, education, experienceYears, bio, photo, open = false, onOpen }) {
  const hoveredAt = useRef(-Infinity);
  const hasDetails = Boolean(education || experienceYears > 0 || bio);
  const showing = hasDetails && open;

  const chips = subjects.length > 0 && (
    <span className="mt-3 flex flex-wrap justify-center gap-1.5">
      {subjects.map((s) => <Badge key={s} color="blue">{s}</Badge>)}
    </span>
  );

  const front = (
    <span aria-hidden={showing} className="teacher-face teacher-person">
      {/* The name is written right below */}
      <span aria-hidden="true" className="teacher-ring">
        <TeacherPhoto name={name} src={photo} className="size-28 text-3xl" />
      </span>
      <span className="mt-5 max-w-full text-xl font-bold wrap-break-word">{name}</span>
      {designation && <span className="mt-1 max-w-full text-sm font-medium text-accent wrap-break-word">{designation}</span>}
      {chips}
      {hasDetails && (
        <span className="mt-auto flex items-center gap-1.5 pt-5 text-xs font-medium text-muted">
          <Icon name="plus" size={14} />
          <span className="[@media(hover:hover)]:hidden">Tap to see more</span>
          <span className="hidden [@media(hover:hover)]:inline">Hover to see more</span>
        </span>
      )}
    </span>
  );

  if (!hasDetails) return <div className="teacher-card"><span className="teacher-body">{front}</span></div>;

  return (
    // The button itself never moves, so a lifting card cannot slip off the cursor.
    // pointerType: a finger also sends pointerenter, and must only tap.
    <button
      type="button"
      aria-pressed={showing}
      className="teacher-card"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        hoveredAt.current = e.timeStamp;
        onOpen(true);
      }}
      onPointerLeave={(e) => e.pointerType === "mouse" && onOpen(false)}
      onClick={(e) => {
        // Moving onto a card and clicking at once is one wish, "show me": do not undo the hover
        if (e.timeStamp - hoveredAt.current > 500) onOpen(!showing);
      }}
    >
      <span className="teacher-body">
        {front}
        <span aria-hidden={!showing} className="teacher-face teacher-details">
          <span className="max-w-full text-base font-bold wrap-break-word">{name}</span>
          {education && <span className="mt-3 max-w-full text-sm text-ink/85 wrap-break-word">{education}</span>}
          {experienceYears > 0 && (
            <span className="mt-1 text-sm font-semibold">{`${experienceYears} ${experienceYears === 1 ? "year" : "years"} teaching`}</span>
          )}
          {bio && <span className="mt-3 max-w-full text-sm leading-relaxed text-muted wrap-break-word">{bio}</span>}
          {chips}
        </span>
      </span>
    </button>
  );
}
