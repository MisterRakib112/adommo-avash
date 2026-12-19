"use client";
import { Component, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Button } from "@/components/ui";

// Pixel size of public/hero-poster.webp (captured from the live scene)
const POSTER = { width: 664, height: 716 };

// three + R3F live in their own chunk, fetched only on this page and only when check3D() allows it
// or the visitor asks for it
const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

// "auto": load the 3D by itself. "ask": poster with a "View in 3D" button (Save-Data, weak CPU/RAM).
// "none": no WebGL, poster only. `?3d` in the URL skips the checks (testing).
function check3D() {
  if (new URLSearchParams(location.search).has("3d")) return "auto";
  try {
    const c = document.createElement("canvas");
    if (!(c.getContext("webgl2") || c.getContext("webgl"))) return "none";
  } catch {
    return "none";
  }
  const weak = navigator.connection?.saveData || (navigator.hardwareConcurrency ?? 8) < 4 || (navigator.deviceMemory ?? 8) < 4;
  return weak ? "ask" : "auto";
}

// Reduced motion keeps the 3D, but still until dragged. Live, so changing the setting needs no reload.
const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (cb) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export default function HeroStage({ accent, modules }) {
  const stageRef = useRef(null);
  const tipRef = useRef(null);
  const reducedMotion = useSyncExternalStore(subscribeReduce, () => matchMedia(REDUCE).matches, () => false);
  const [ask, setAsk] = useState(false); // offer the "View in 3D" button
  const [load3D, setLoad3D] = useState(false);
  const [ready, setReady] = useState(false);
  const [onScreen, setOnScreen] = useState(true);

  // Start the 3D download after the page has loaded and the browser is idle,
  // so it never competes with first paint. Fonts first: the scene draws text.
  useEffect(() => {
    let idleId;
    const start = () => {
      const mode = check3D();
      if (mode === "auto") document.fonts.ready.then(() => setLoad3D(true));
      else if (mode === "ask") setAsk(true);
    };
    const whenIdle = () => (idleId = "requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 1200));
    if (document.readyState === "complete") whenIdle();
    else addEventListener("load", whenIdle, { once: true });
    return () => {
      removeEventListener("load", whenIdle);
      if ("cancelIdleCallback" in window) cancelIdleCallback(idleId);
      clearTimeout(idleId);
    };
  }, []);

  // Off screen: stop rendering the 3D, and pause the hero's grid floor (CSS reads data-offscreen)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      setOnScreen(e.isIntersecting);
      stageRef.current?.closest("section")?.toggleAttribute("data-offscreen", !e.isIntersecting);
    });
    io.observe(stageRef.current);
    return () => io.disconnect();
  }, []);

  return (
    // .hero-recede (globals.css): shrinks and fades while scrolling past, as a CSS scroll-driven
    // animation, so it runs off the main thread that the 3D scene is using
    <div
      ref={stageRef}
      className="hero-recede relative h-[400px] sm:h-[460px] lg:h-[min(660px,80vh)] lg:min-h-[460px]"
    >
      {/* Poster and canvas share one box (it bleeds past the stage), so the swap lines up.
          The mask softens the left/right edges where formulas would be cut. */}
      <div className="absolute -inset-x-[8%] -inset-y-[4%] [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] lg:-inset-y-[6%] lg:-left-[10%] lg:-right-[4%]">
        <Image
          src="/hero-poster.webp"
          alt=""
          width={POSTER.width}
          height={POSTER.height}
          loading="eager"
          sizes="(min-width: 1024px) 50vw, 100vw"
          className={`absolute inset-0 size-full object-contain transition-opacity duration-(--dur-reveal) ${ready ? "opacity-0" : "opacity-100"}`}
        />
        {load3D && (
          <SceneBoundary onFail={() => setAsk(false)}>
            <div className={`absolute inset-0 transition-opacity duration-(--dur-reveal) ${ready ? "opacity-100" : "opacity-0"}`}>
              <HeroScene accent={accent} modules={modules} active={onScreen} reducedMotion={reducedMotion} tipRef={tipRef} stageRef={stageRef} onReady={() => setReady(true)} />
            </div>
          </SceneBoundary>
        )}
      </div>

      {ask && !ready && (
        <div className="absolute inset-x-0 bottom-2 flex justify-center">
          <Button variant="secondary" size="sm" className="min-h-11 border border-line-strong" loading={load3D} onClick={() => setLoad3D(true)}>
            View in 3D
          </Button>
        </div>
      )}

      {load3D && (
        <SceneBoundary>
          <div
            ref={tipRef}
            data-show="false"
            className="pointer-events-none absolute left-0 top-0 z-10 max-w-60 [transform:translate(-50%,-130%)] rounded-xl border border-accent bg-canvas/95 px-3 py-2 text-sm opacity-0 transition-opacity duration-(--dur-fast) data-[show=true]:opacity-100"
          >
            <b className="block font-semibold" />
            <span className="text-muted" />
          </div>
          {ready && (
            <p className="absolute inset-x-0 -bottom-2 text-center text-xs text-muted">
              Drag to rotate · <span className="pointer-fine:hidden">tap</span><span className="hidden pointer-fine:inline">hover</span> a module
            </p>
          )}
        </SceneBoundary>
      )}
    </div>
  );
}

// If WebGL fails mid-way, keep the poster instead of breaking the page
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
