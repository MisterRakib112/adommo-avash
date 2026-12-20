"use client";
import { m } from "motion/react";
import { ease, dur, rise, stagger } from "@/lib/motion";

// Fade + rise when scrolled into view, once. MotionConfig reducedMotion="user" (MotionProvider)
// drops the rise for people who ask for less motion and keeps the fade.
const VIEW = { once: true, margin: "0px 0px -12% 0px" };

const item = {
  hidden: { opacity: 0, y: rise.landing },
  shown: { opacity: 1, y: 0, transition: { duration: dur.reveal, ease: ease.out } },
};

// A single block
export function Reveal({ as = "div", className = "", delay = 0, children, ...props }) {
  const Tag = m[as];
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={VIEW}
      variants={{ ...item, shown: { ...item.shown, transition: { ...item.shown.transition, delay } } }}
      {...props}
    >
      {children}
    </Tag>
  );
}

// A group whose RevealItem children enter one after another
// gap: seconds between items (80ms keeps a group reading as one motion)
export function RevealGroup({ as = "div", className = "", gap = 0.08, children, ...props }) {
  const Tag = m[as];
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={VIEW}
      variants={{ hidden: {}, shown: { transition: { staggerChildren: gap } } }}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function RevealItem({ as = "div", className = "", children, ...props }) {
  const Tag = m[as];
  return (
    <Tag className={className} variants={item} {...props}>
      {children}
    </Tag>
  );
}

// Eyebrow + title + lead for a landing section, revealed as one group
export function SectionHeader({ eyebrow, title, lead, align = "center", className = "", ...props }) {
  return (
    <RevealGroup
      as="header"
      gap={stagger.landing}
      className={`mb-12 max-w-2xl ${align === "center" ? "mx-auto text-center" : ""} ${className}`}
      {...props}
    >
      {eyebrow && (
        <RevealItem as="p" className="text-sm font-semibold uppercase tracking-[0.12em] text-accent">
          {eyebrow}
        </RevealItem>
      )}
      <RevealItem as="h2" className="mt-3 text-title font-extrabold text-balance">
        {title}
      </RevealItem>
      {lead && (
        <RevealItem as="p" className="mt-4 text-lg leading-relaxed text-pretty text-muted">
          {lead}
        </RevealItem>
      )}
    </RevealGroup>
  );
}
