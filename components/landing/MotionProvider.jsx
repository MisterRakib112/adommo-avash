"use client";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";

// Public pages only. LazyMotion + `m.*` loads the small animation bundle (~15 KB) instead of the
// full one; `strict` throws if someone uses `motion.*` by mistake. reducedMotion="user" turns
// transform animations off for people who ask for less motion; opacity fades stay.
export default function MotionProvider({ children }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
