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

// The website card: a flashcard with the person on the front and their details on the back. The parent
// keeps `flipped`, so only one card is turned at a time. A teacher with no details gets a plain card.
// No Motion in here: the admin page shows it as a live preview, and dashboards do not load Motion.
// The flip, ring and lift are CSS (.teacher-* in globals.css). Only spans, as a button allows no <h3> or <p>.
export default function TeacherCard({ name, subjects, designation, education, experienceYears, bio, photo, flipped = false, onFlip }) {
  const hoveredAt = useRef(-Infinity);
  const hasBack = Boolean(education || experienceYears > 0 || bio);
  const back = hasBack && flipped;

  const chips = subjects.length > 0 && (
    <span className="mt-3 flex flex-wrap justify-center gap-1.5">
      {subjects.map((s) => <Badge key={s} color="blue">{s}</Badge>)}
    </span>
  );

  const front = (
    <span aria-hidden={back} className="teacher-face">
      {/* The name is written right below */}
      <span aria-hidden="true" className="teacher-ring">
        <TeacherPhoto name={name} src={photo} className="size-28 text-3xl" />
      </span>
      <span className="mt-5 max-w-full text-xl font-bold wrap-break-word">{name}</span>
      {designation && <span className="mt-1 max-w-full text-sm font-medium text-accent wrap-break-word">{designation}</span>}
      {chips}
      {hasBack && (
        <span className="mt-auto flex items-center gap-1.5 pt-5 text-xs font-medium text-muted">
          <Icon name="flip" size={14} />
          <span className="[@media(hover:hover)]:hidden">Tap to see more</span>
          <span className="hidden [@media(hover:hover)]:inline">Hover to see more</span>
        </span>
      )}
    </span>
  );

  if (!hasBack) return <div className="teacher-card"><span className="teacher-turn">{front}</span></div>;

  return (
    // The button itself never moves, so a turning card cannot slip off the cursor.
    // pointerType: a finger also sends pointerenter, and must only tap.
    <button
      type="button"
      aria-pressed={back}
      className="teacher-card"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        hoveredAt.current = e.timeStamp;
        onFlip(true);
      }}
      onPointerLeave={(e) => e.pointerType === "mouse" && onFlip(false)}
      onClick={(e) => {
        // Moving onto a card and clicking at once is one wish, "turn it": do not undo the hover
        if (e.timeStamp - hoveredAt.current > 500) onFlip(!back);
      }}
    >
      <span className="teacher-turn">
        {front}
        <span aria-hidden={!back} className="teacher-face teacher-back">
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
