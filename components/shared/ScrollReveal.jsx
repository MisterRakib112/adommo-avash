"use client";
import { useEffect, useRef, useState } from "react";

// Fades and rises its content the first time it comes into view, including content already
// on screen when the page opens. Plays once. The movement itself is CSS (.reveal in globals.css).
// order: a small step of delay, so cards that appear together arrive one after another.
export default function ScrollReveal({ order = 0, className = "", children }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        io.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} data-shown={shown} style={{ "--order": order }} className={`reveal ${className}`}>
      {children}
    </div>
  );
}
