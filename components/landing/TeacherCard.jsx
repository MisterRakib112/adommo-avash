"use client";
import { useState } from "react";
import { Badge } from "@/components/ui";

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
    <span className={`relative grid aspect-square shrink-0 place-items-center overflow-hidden rounded-full bg-[linear-gradient(135deg,color-mix(in_oklab,var(--brand-cyan),black_40%),var(--brand-purple)_55%,var(--brand-pink-deep))] font-bold text-white ${className}`}>
      <span aria-hidden={Boolean(src)}>{initials(name)}</span>
      {src && src !== broken && (
        // eslint-disable-next-line @next/next/no-img-element -- already a small 480px WebP from our API
        <img src={src} alt={name} width={480} height={480} loading="lazy" decoding="async" onError={() => setBroken(src)} className="absolute inset-0 size-full object-cover" />
      )}
    </span>
  );
}

// The website card. No Motion in here: the admin page shows it as a live preview, and dashboards
// do not load Motion. The ring and the hover lift are CSS (.teacher-* in globals.css).
export default function TeacherCard({ name, subjects, designation, education, experienceYears, bio, photo }) {
  return (
    <article className="teacher-card flex h-full flex-col items-center rounded-3xl border border-line bg-surface p-6 text-center text-ink shadow-card">
      <span className="teacher-ring">
        <TeacherPhoto name={name} src={photo} className="size-28 text-3xl" />
      </span>
      <h3 className="mt-5 max-w-full text-xl font-bold wrap-break-word">{name}</h3>
      {designation && <p className="mt-1 max-w-full text-sm font-medium text-accent wrap-break-word">{designation}</p>}
      {subjects.length > 0 && (
        <ul aria-label="Subjects" className="mt-3 flex flex-wrap justify-center gap-1.5">
          {subjects.map((s) => (
            <li key={s}><Badge color="blue">{s}</Badge></li>
          ))}
        </ul>
      )}
      {education && <p className="mt-4 max-w-full text-sm text-ink/85 wrap-break-word">{education}</p>}
      {experienceYears > 0 && (
        <p className="mt-1 text-sm font-semibold">{experienceYears} {experienceYears === 1 ? "year" : "years"} teaching</p>
      )}
      {bio && <p className="mt-3 max-w-full text-sm leading-relaxed text-muted wrap-break-word">{bio}</p>}
    </article>
  );
}
