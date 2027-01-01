"use client";
/* eslint-disable react-hooks/immutability -- three.js objects (camera, materials, meshes) are mutable by
   design; R3F mutates them inside useFrame and effects, never during render. */
// The 3D hero, ported from design/eduhero.html to React Three Fiber.
// Loaded only on the landing page, through next/dynamic (see HeroStage.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useColor } from "@/components/shared/ColorPicker";

const SPIN = (Math.PI * 2) / 30; // idle auto-rotation: one turn in 30 s
const TILT = THREE.MathUtils.degToRad(15); // most the scene turns towards the cursor
const PLANET_COLORS = ["cyan", "violet", "pink", "amber"];
const FORMULAS = [
  ["E = mc²", -5.3, 3.3, -2.2, "violet"], ["π", -2.4, 4.1, -3.5, "cyan"], ["H₂O", 5.9, 0.7, -3.2, "pink"],
  ["∑", 1.9, 4.4, -4.5, "amber"], ["√x", -6.4, 0.5, -3.6, "cyan"], ["sin²θ + cos²θ = 1", 1.4, -4.3, -3.4, "violet"],
  ["∫ f(x) dx", -2.9, -4.0, -2.6, "pink"], ["F = ma", 6.1, -2.5, -2.6, "amber"], ["PV = nRT", -6.2, -2.9, -4.2, "cyan"],
  ["Δx", 3.8, -3.7, -1.6, "violet"], ["a² + b² = c²", -0.6, 5.0, -5.5, "violet"],
];

// The theme's colours as hex, which three.js and canvas text need. "soft" ones are mixed with white.
function usePalette() {
  const theme = useColor();
  return useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const palette = { soft: {} };
    for (const name of ["violet", "purple", "pink", "pink-deep", "cyan", "amber"]) {
      const color = new THREE.Color(css.getPropertyValue(`--brand-${name}`).trim());
      palette[name] = `#${color.getHexString()}`;
      palette.soft[name] = `#${color.lerp(new THREE.Color("white"), 0.35).getHexString()}`;
    }
    palette.night = `#${new THREE.Color(palette.purple).multiplyScalar(0.07).getHexString()}`; // cap and name tags
    return palette;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the CSS variables read here change with the theme
  }, [theme]);
}

/**
 * modules: [{ title, text }], one orbiting planet each
 * active:  false stops the render loop (hero off screen)
 * reducedMotion: nothing moves by itself and drags have no inertia. Cursor tilt, drag and planets still work
 * tipRef / stageRef: DOM tooltip shown over a hovered planet
 */
export default function HeroScene({ modules, active, reducedMotion, tipRef, stageRef, onReady }) {
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, 1.5));
  return (
    <Canvas
      dpr={dpr}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 38, near: 0.1, far: 100, position: [0, 1.4, 15] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => (gl.toneMappingExposure = 1.1)}
      style={{ touchAction: "pan-y", cursor: "grab" }}
      aria-hidden="true"
    >
      {/* Drop resolution when the GPU struggles, raise it back when it recovers */}
      <PerformanceMonitor
        onDecline={() => setDpr(1)}
        onIncline={() => setDpr(Math.min(window.devicePixelRatio, 1.75))}
      />
      <World modules={modules} reducedMotion={reducedMotion} tipRef={tipRef} stageRef={stageRef} onReady={onReady} />
    </Canvas>
  );
}

function World({ modules, reducedMotion, tipRef, stageRef, onReady }) {
  const palette = usePalette();
  const accent = palette.cyan; // platform, rings, light and label borders
  const { camera, gl, size } = useThree();
  const root = useRef();
  const center = useRef();
  const cap = useRef();
  const orbit = useRef();
  const atom = useRef();
  const dna = useRef();
  const particles = useRef();
  const platformRing = useRef();
  const planets = useRef([]);
  const halos = useRef([]);
  const labels = useRef([]);
  const formulas = useRef([]);
  const electrons = useRef([]);
  const hovered = useRef(-1);
  const ready = useRef(false);

  const small = size.width < 600;
  const glow = useMemo(() => makeGlowTexture(), []);

  // Materials in the accent colour
  const accentMats = useMemo(
    () => ({
      platform: new THREE.MeshBasicMaterial({ color: accent, map: glow, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
      ring: new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.6 }),
    }),
    [glow, accent]
  );

  // Camera distance follows the canvas shape, so phones see the whole orbit
  useEffect(() => {
    const aspect = size.width / size.height;
    camera.position.z = aspect < 1 ? 17 / Math.max(aspect, 0.62) : 17;
    camera.updateProjectionMatrix();
  }, [camera, size]);

  // Idle: the scene turns slowly. A mouse over it stops the turn and tilts it instead; dragging rotates it.
  // px/py: cursor from the canvas centre (-1..1). rot: drag + auto-rotation. spin: 0..1 share of SPIN.
  const input = useRef({ px: 0, py: 0, over: false, dragging: false, lastX: 0, rot: 0, vel: 0, tilt: 0, spin: 0, resumeAt: 0 });
  useEffect(() => {
    const s = input.current;
    const el = gl.domElement;
    const resumeIn = (ms) => (s.resumeAt = Math.max(s.resumeAt, performance.now() + ms));
    const enter = (e) => {
      if (e.pointerType === "mouse") s.over = true;
    };
    const leave = (e) => {
      if (e.pointerType !== "mouse") return;
      s.over = false;
      s.px = s.py = 0;
      resumeIn(600);
    };
    const move = (e) => {
      if (s.dragging) {
        s.vel = (e.clientX - s.lastX) * 0.006;
        s.rot += s.vel;
        s.lastX = e.clientX;
      } else if (e.pointerType === "mouse") {
        const box = el.getBoundingClientRect();
        s.px = THREE.MathUtils.clamp(((e.clientX - box.left) / box.width) * 2 - 1, -1, 1);
        s.py = THREE.MathUtils.clamp(((e.clientY - box.top) / box.height) * 2 - 1, -1, 1);
      }
    };
    const down = (e) => {
      if (e.button !== 0) return; // a right-click menu can swallow the release and leave the drag stuck
      s.dragging = true;
      s.vel = 0; // grabbing it stops any leftover slide
      s.lastX = e.clientX;
      el.setPointerCapture(e.pointerId); // keep the drag when the pointer leaves the canvas
      el.style.cursor = "grabbing";
    };
    const up = (e) => {
      s.dragging = false;
      el.style.cursor = ""; // back to the grab cursor set on <Canvas>
      resumeIn(e.pointerType === "mouse" ? 1500 : 2000);
    };
    const listeners = { pointerenter: enter, pointerleave: leave, pointermove: move, pointerdown: down, pointerup: up, pointercancel: up };
    for (const type in listeners) el.addEventListener(type, listeners[type]);
    return () => {
      for (const type in listeners) el.removeEventListener(type, listeners[type]);
    };
  }, [gl]);

  // Planet name tags
  useEffect(() => {
    labels.current.forEach((label, i) => {
      setSpriteText(label, modules[i].title, { color: "#ffffff", fontSize: 56, weight: 700, bg: `${palette.night}d1`, border: palette.cyan, height: 0.36 });
    });
  }, [palette, modules]);

  const tmp = useMemo(() => new THREE.Vector3(), []);
  const t = useRef(0);

  useFrame((_, delta) => {
    const dt = reducedMotion ? 0 : Math.min(delta, 0.05); // 0 freezes everything driven by time
    const time = (t.current += dt);
    const s = input.current;

    center.current.rotation.y += dt * 0.3;
    center.current.position.y = Math.sin(time * 1.2) * 0.12;
    cap.current.rotation.x = Math.sin(time * 0.9) * 0.05;

    // Orbit slows while a module is hovered
    orbit.current.rotation.y += dt * (hovered.current >= 0 ? 0.03 : 0.2);
    planets.current.forEach((p, i) => {
      const on = i === hovered.current;
      const k = on ? 1.35 : 1;
      p.parent.scale.lerp(tmp.set(k, k, k), 0.15);
      p.material.emissiveIntensity += ((on ? 0.9 : 0.35) - p.material.emissiveIntensity) * 0.15;
      const h = on ? 2.9 : 2.1;
      halos.current[i].scale.lerp(tmp.set(h, h, h), 0.15);
      p.rotation.y += dt;
    });

    atom.current.rotation.y += dt * 0.5;
    atom.current.position.y = 3 + Math.sin(time * 0.8) * 0.15;
    electrons.current.forEach((e, i) => {
      const a = time * (2.2 + i * 0.5) + i * 2.1;
      e.position.set(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0);
    });
    dna.current.rotation.y += dt * 0.7;
    formulas.current.forEach((f, i) => (f.position.y = FORMULAS[i][2] + Math.sin(time * 0.7 + i * 1.7) * 0.18));
    particles.current.rotation.y += dt * 0.015;
    platformRing.current.scale.setScalar(1 + Math.sin(time * 2) * 0.03);

    // Auto-rotation eases out in 0.4 s and back in over 0.8 s, always from the current angle
    const idle = !s.over && !s.dragging && performance.now() >= s.resumeAt;
    s.spin = THREE.MathUtils.clamp(idle ? 1 : 0, s.spin - dt / 0.4, s.spin + dt / 0.8);
    s.vel *= 0.94; // also while held still, so a paused drag does not slide on release
    if (reducedMotion) s.vel = s.spin = 0;
    if (!s.dragging) s.rot += s.vel + s.spin * SPIN * dt;
    s.tilt += (s.px * TILT - s.tilt) * 0.06;

    const r = root.current;
    r.rotation.y = s.rot + s.tilt;
    r.rotation.x += (s.py * 0.1 - r.rotation.x) * 0.06;
    camera.position.x += (s.px * 0.6 - camera.position.x) * 0.04;
    camera.position.y += (1.4 - s.py * 0.4 - camera.position.y) * 0.04;
    camera.lookAt(0, 0.4, 0);

    // Tooltip follows the hovered planet
    const tip = tipRef.current;
    if (hovered.current >= 0 && tip && stageRef.current) {
      planets.current[hovered.current].getWorldPosition(tmp).project(camera);
      const c = gl.domElement.getBoundingClientRect();
      const st = stageRef.current.getBoundingClientRect();
      const edge = tip.offsetWidth / 2 + 8; // keep the whole label on screen
      const x = Math.max(edge, Math.min(document.documentElement.clientWidth - edge, ((tmp.x + 1) / 2) * c.width + c.left));
      tip.style.translate = `${x - st.left}px ${((1 - tmp.y) / 2) * c.height + c.top - st.top}px`;
    }

    if (!ready.current) {
      ready.current = true;
      requestAnimationFrame(() => onReady?.()); // after the first frame is on screen
    }
  });

  function hover(i) {
    hovered.current = i;
    if (!input.current.dragging) gl.domElement.style.cursor = i >= 0 ? "pointer" : "";
    const tip = tipRef.current;
    if (!tip) return;
    if (i >= 0) {
      tip.querySelector("b").textContent = modules[i].title;
      tip.querySelector("span").textContent = modules[i].text;
    }
    tip.dataset.show = i >= 0 ? "true" : "false";
  }

  return (
    <>
      <ambientLight color={palette.soft.violet} intensity={0.75} />
      <directionalLight position={[4, 8, 7]} intensity={1.7} />
      <pointLight color={accent} position={[-6, 2, 4]} intensity={2.4} decay={0} />
      <pointLight color={palette.cyan} position={[6, -3, 3]} intensity={1.6} decay={0} />

      <group ref={root} scale={small ? 0.8 : 1}>
        {/* Books + graduation cap */}
        <group ref={center}>
          <group position-y={-1.25}>
            <Book color={palette.purple} width={3.3} y={0} rotY={0.05} />
            <Book color={palette.cyan} width={3.1} y={0.48} rotY={0.32} />
            <Book color={palette["pink-deep"]} width={2.9} y={0.96} rotY={-0.14} />
          </group>
          <Cap ref={cap} />
        </group>

        {/* Glowing platform */}
        <mesh rotation-x={-Math.PI / 2} position-y={-1.55} material={accentMats.platform}>
          <planeGeometry args={[7.5, 7.5]} />
        </mesh>
        <mesh ref={platformRing} rotation-x={Math.PI / 2} position-y={-1.52} material={accentMats.ring}>
          <torusGeometry args={[2.55, 0.022, 8, 160]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position-y={-1.52} material={accentMats.ring}>
          <torusGeometry args={[3, 0.01, 6, 160]} />
        </mesh>

        {/* Module orbit */}
        <group rotation={[0.3, 0, -0.14]}>
          <mesh rotation-x={Math.PI / 2} material={accentMats.ring}>
            <torusGeometry args={[4.7, 0.016, 8, 220]} />
          </mesh>
          <OrbitDots />
          <group ref={orbit}>
            {modules.map((m, i) => {
              const a = (i / modules.length) * Math.PI * 2;
              const c = palette[PLANET_COLORS[i % PLANET_COLORS.length]];
              return (
                // Handlers on the group: the halo and label count too, as the sphere alone is a tiny touch target.
                // A finger tap fires no hover, so it selects through onClick until the next tap elsewhere.
                <group
                  key={m.title}
                  position={[Math.cos(a) * 4.7, 0, Math.sin(a) * 4.7]}
                  onPointerOver={(e) => (e.stopPropagation(), hover(i))}
                  onPointerOut={() => hover(-1)}
                  onClick={(e) => (e.stopPropagation(), hover(i))}
                  onPointerMissed={() => hover(-1)}
                >
                  <mesh ref={(el) => (planets.current[i] = el)}>
                    <sphereGeometry args={[0.42, 32, 32]} />
                    <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.35} roughness={0.3} metalness={0.2} />
                  </mesh>
                  <sprite ref={(el) => (halos.current[i] = el)} scale={2.1}>
                    <spriteMaterial map={glow} color={c} transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </sprite>
                  <sprite ref={(el) => (labels.current[i] = el)} position-y={0.85}>
                    <spriteMaterial transparent depthWrite={false} />
                  </sprite>
                </group>
              );
            })}
          </group>
        </group>

        {/* Atom */}
        <group ref={atom} position={[4.3, 3, -2.2]}>
          <mesh>
            <sphereGeometry args={[0.26, 24, 24]} />
            <meshStandardMaterial color={palette.pink} emissive={palette.pink} emissiveIntensity={0.6} />
          </mesh>
          <sprite scale={1.4}>
            <spriteMaterial map={glow} color={palette.pink} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[1.1, 0, (i * Math.PI) / 3]}>
              <mesh>
                <torusGeometry args={[0.95, 0.014, 6, 90]} />
                <meshBasicMaterial color={palette.soft.violet} transparent opacity={0.7} />
              </mesh>
              <mesh ref={(el) => (electrons.current[i] = el)}>
                <sphereGeometry args={[0.075, 12, 12]} />
                <meshBasicMaterial color={palette.soft.cyan} />
              </mesh>
            </group>
          ))}
        </group>

        <Dna ref={dna} />

        {FORMULAS.map(([txt, x, y, z, col], i) => (
          <FormulaSprite key={txt} ref={(el) => (formulas.current[i] = el)} text={txt} color={palette.soft[col]} position={[x, y, z]} />
        ))}
      </group>

      <Particles ref={particles} count={small ? 320 : 650} glow={glow} />
    </>
  );
}

/* ---------- pieces ---------- */

function Book({ color, width: w, y, rotY }) {
  const h = 0.46, d = 2.25, t = 0.06;
  return (
    <group position-y={y} rotation-y={rotY}>
      <mesh position-y={h / 2 - t / 2}>
        <boxGeometry args={[w, t, d]} />
        <meshStandardMaterial color={color} roughness={0.42} metalness={0.12} />
      </mesh>
      <mesh position-y={-h / 2 + t / 2}>
        <boxGeometry args={[w, t, d]} />
        <meshStandardMaterial color={color} roughness={0.42} metalness={0.12} />
      </mesh>
      <mesh position-x={-w / 2 + t / 2}>
        <boxGeometry args={[t, h, d]} />
        <meshStandardMaterial color={color} roughness={0.42} metalness={0.12} />
      </mesh>
      <mesh position-x={(t - 0.08) / 2}>
        <boxGeometry args={[w - t - 0.08, h - 2 * t, d - 0.1]} />
        <meshStandardMaterial color="#f5efe0" roughness={0.95} />
      </mesh>
      <mesh position-x={-w / 2 + 0.32}>
        <boxGeometry args={[0.075, h + 0.004, d + 0.004]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

function Cap({ ref }) {
  const palette = usePalette();
  const reach = 2.7 / Math.SQRT2 - 0.06;
  const gold = <meshStandardMaterial color="#fbbf24" metalness={0.75} roughness={0.28} emissive="#3a2600" />;
  const cloth = <meshStandardMaterial color={palette.night} roughness={0.38} metalness={0.45} />;
  return (
    <group ref={ref} position-y={0.28} rotation-z={-0.07}>
      <mesh>
        <cylinderGeometry args={[0.86, 0.96, 0.55, 48]} />
        {cloth}
      </mesh>
      <mesh position-y={0.32} rotation-y={Math.PI / 4}>
        <boxGeometry args={[2.7, 0.09, 2.7]} />
        {cloth}
      </mesh>
      <mesh position-y={0.4}>
        <sphereGeometry args={[0.1, 16, 16]} />
        {gold}
      </mesh>
      <mesh rotation-z={Math.PI / 2} position={[reach / 2, 0.39, 0]}>
        <cylinderGeometry args={[0.025, 0.025, reach, 8]} />
        {gold}
      </mesh>
      <mesh position={[reach, -0.07, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.9, 8]} />
        {gold}
      </mesh>
      <mesh position={[reach, -0.62, 0]}>
        <coneGeometry args={[0.13, 0.38, 16]} />
        {gold}
      </mesh>
    </group>
  );
}

function OrbitDots() {
  const palette = usePalette();
  const geo = useMemo(() => {
    const p = [];
    for (let i = 0; i < 140; i++) {
      const a = (i / 140) * Math.PI * 2;
      p.push(Math.cos(a) * 5.7, 0, Math.sin(a) * 5.7);
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial color={palette.violet} size={0.06} transparent opacity={0.6} />
    </points>
  );
}

function Dna({ ref }) {
  const palette = usePalette();
  const steps = useMemo(() => Array.from({ length: 15 }, (_, k) => ({ y: k * 0.22 - 1.5, a: k * 0.52 })), []);
  const bead = useMemo(() => new THREE.SphereGeometry(0.1, 12, 12), []);
  const rod = useMemo(() => new THREE.CylinderGeometry(0.022, 0.022, 1, 6), []);
  const mats = useMemo(
    () => ({
      a: new THREE.MeshStandardMaterial({ color: palette.cyan, emissive: palette.cyan, emissiveIntensity: 0.2 }),
      b: new THREE.MeshStandardMaterial({ color: palette.pink, emissive: palette.pink, emissiveIntensity: 0.2 }),
      rod: new THREE.MeshStandardMaterial({ color: palette.soft.violet, transparent: true, opacity: 0.55 }),
    }),
    [palette]
  );
  return (
    <group ref={ref} position={[-4.7, -1.9, -1.4]} rotation-z={0.25}>
      {steps.map(({ y, a }) => (
        <group key={y} position-y={y} rotation-y={a}>
          <mesh geometry={bead} material={mats.a} position-x={0.52} />
          <mesh geometry={bead} material={mats.b} position-x={-0.52} />
          <mesh geometry={rod} material={mats.rod} rotation-z={Math.PI / 2} />
        </group>
      ))}
    </group>
  );
}

function FormulaSprite({ ref, text, color, position }) {
  const local = useRef();
  useEffect(() => {
    setSpriteText(local.current, text, { color, fontSize: 72, weight: 600, height: 0.55 });
  }, [text, color]);
  return (
    <sprite
      ref={(el) => {
        local.current = el;
        ref(el);
      }}
      position={position}
    >
      <spriteMaterial transparent depthWrite={false} opacity={0.85} />
    </sprite>
  );
}

function Particles({ ref, count, glow }) {
  const palette = usePalette();
  const geo = useMemo(() => {
    const p = [];
    const rand = seeded(7); // same field every render
    for (let i = 0; i < count; i++) {
      const r = 7 + rand() * 9, th = rand() * Math.PI * 2, ph = Math.acos(2 * rand() - 1);
      p.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.7, r * Math.sin(ph) * Math.sin(th) - 4);
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  }, [count]);
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial map={glow} color={palette.soft.violet} size={0.18} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
}

// mulberry32: tiny deterministic PRNG
function seeded(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- textures ---------- */

// Text drawn to a canvas texture, keeping its aspect ratio
function setSpriteText(sprite, text, o) {
  if (!sprite) return;
  const fs = o.fontSize, pad = o.bg ? fs * 0.5 : fs * 0.2;
  const font = `${o.weight} ${fs}px Sora, sans-serif`;
  const c = document.createElement("canvas"), ctx = c.getContext("2d");
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width + pad * 2), h = Math.ceil(fs * 1.55);
  c.width = w;
  c.height = h;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (o.bg) {
    ctx.beginPath();
    ctx.roundRect(2, 2, w - 4, h - 4, h / 2);
    ctx.fillStyle = o.bg;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = o.border;
    ctx.stroke();
  } else {
    ctx.shadowColor = o.color;
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = o.color;
  ctx.fillText(text, w / 2, h / 2 + fs * 0.04);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  sprite.material.map?.dispose();
  sprite.material.map = tex;
  sprite.material.needsUpdate = true;
  sprite.scale.set(o.height * (w / h), o.height, 1);
}

function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,.55)");
  g.addColorStop(0.6, "rgba(255,255,255,.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
