"use client";

import { useEffect, useRef, useState } from "react";
import { EASES, ensureGsapPlugins, gsap } from "@/lib/motion/gsap-config";
import { useFinePointer, useReducedMotion } from "@/lib/motion/hooks";

export type CursorMode =
  "default" | "button" | "card" | "download" | "viewer" | "search" | "external";

interface ModeSpec {
  label: string;
  width: number;
  height: number;
  borderRadius: number;
  magnetic: boolean;
  bgDark: string;
  bgLight: string;
  border: string;
}

const MODE_SPECS: Record<CursorMode, ModeSpec> = {
  default: {
    label: "",
    width: 30,
    height: 30,
    borderRadius: 999,
    magnetic: false,
    bgDark: "rgba(139, 92, 246, 0.04)",
    bgLight: "rgba(124, 58, 237, 0.05)",
    border: "rgba(139, 92, 246, 0.45)",
  },
  button: {
    label: "OPEN",
    width: 66,
    height: 66,
    borderRadius: 999,
    magnetic: true,
    bgDark: "rgba(255, 255, 255, 0.94)",
    bgLight: "rgba(15, 15, 22, 0.92)",
    border: "rgba(167, 139, 250, 0.65)",
  },
  card: {
    label: "EXPLORE",
    width: 96,
    height: 34,
    borderRadius: 12,
    magnetic: false,
    bgDark: "rgba(18, 18, 28, 0.88)",
    bgLight: "rgba(15, 15, 22, 0.90)",
    border: "rgba(56, 189, 248, 0.65)",
  },
  download: {
    label: "DOWNLOAD",
    width: 82,
    height: 82,
    borderRadius: 22,
    magnetic: true,
    bgDark: "rgba(124, 58, 237, 0.92)",
    bgLight: "rgba(109, 40, 217, 0.92)",
    border: "rgba(56, 189, 248, 0.8)",
  },
  viewer: {
    label: "DRAG",
    width: 90,
    height: 90,
    borderRadius: 999,
    magnetic: false,
    bgDark: "rgba(15, 23, 42, 0.55)",
    bgLight: "rgba(15, 23, 42, 0.72)",
    border: "rgba(56, 189, 248, 0.85)",
  },
  search: {
    label: "SEARCH",
    width: 94,
    height: 32,
    borderRadius: 999,
    magnetic: false,
    bgDark: "rgba(30, 27, 75, 0.72)",
    bgLight: "rgba(17, 24, 39, 0.84)",
    border: "rgba(192, 132, 252, 0.7)",
  },
  external: {
    label: "VISIT",
    width: 72,
    height: 32,
    borderRadius: 999,
    magnetic: true,
    bgDark: "rgba(255, 255, 255, 0.94)",
    bgLight: "rgba(15, 15, 22, 0.92)",
    border: "rgba(56, 189, 248, 0.7)",
  },
};

interface CursorParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: "dot" | "diamond" | "spark";
  rot: number;
}

const MAX_PARTICLES = 28;
const PARTICLE_COLORS = ["#38bdf8", "#a855f7", "#c084fc", "#60a5fa", "#f472b6"];

function resolveTargetContext(target: EventTarget | null): {
  mode: CursorMode;
  el: HTMLElement | null;
} {
  if (!(target instanceof Element)) {
    return { mode: "default", el: null };
  }

  const tagged = target.closest<HTMLElement>("[data-cursor]");
  if (tagged) {
    const raw = tagged.dataset.cursor;
    if (
      raw === "button" ||
      raw === "card" ||
      raw === "download" ||
      raw === "viewer" ||
      raw === "search" ||
      raw === "external"
    ) {
      return { mode: raw, el: tagged };
    }
    if (raw === "link") {
      return { mode: "button", el: tagged };
    }
  }

  const anchor = target.closest<HTMLAnchorElement>("a[href]");
  if (anchor) {
    const isExt =
      anchor.target === "_blank" ||
      anchor.getAttribute("href")?.startsWith("http") === true;
    return { mode: isExt ? "external" : "button", el: anchor };
  }

  const btn = target.closest<HTMLElement>("button, [role='button']");
  if (btn) {
    return { mode: "button", el: btn };
  }

  const input = target.closest<HTMLElement>(
    "input[type='text'], input[role='searchbox']",
  );
  if (input) {
    return { mode: "search", el: input };
  }

  return { mode: "default", el: null };
}

export function CustomCursor() {
  const reducedMotion = useReducedMotion();
  const finePointer = useFinePointer();
  const enabled = finePointer && !reducedMotion;

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [mode, setMode] = useState<CursorMode>("default");
  const [visible, setVisible] = useState(false);

  // Morph Layer 2 (ring) & Layer 1 (dot) cleanly on mode change
  useEffect(() => {
    if (!enabled) return;
    ensureGsapPlugins();
    const ring = ringRef.current;
    const dot = dotRef.current;
    const label = labelRef.current;
    if (!ring || !dot || !label) return;

    const spec = MODE_SPECS[mode];
    const isDark = document.documentElement.classList.contains("dark");

    const ctx = gsap.context(() => {
      gsap.to(ring, {
        width: spec.width,
        height: spec.height,
        borderRadius: spec.borderRadius,
        backgroundColor: isDark ? spec.bgDark : spec.bgLight,
        borderColor: spec.border,
        duration: 0.36,
        ease: EASES.expoOut,
        overwrite: "auto",
      });

      gsap.to(dot, {
        scale: mode === "default" ? 1 : 0,
        opacity: mode === "default" ? 1 : 0,
        duration: 0.22,
        ease: EASES.quartOut,
        overwrite: "auto",
      });

      gsap.fromTo(
        label,
        { opacity: 0, scale: 0.78 },
        {
          opacity: spec.label ? 1 : 0,
          scale: spec.label ? 1 : 0.78,
          duration: 0.26,
          ease: EASES.expoOut,
          overwrite: "auto",
        },
      );
    });

    return () => ctx.revert();
  }, [enabled, mode]);

  // Main 60 FPS GSAP Ticker Physics & Particle Engine
  useEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove("iconova-cursor-active");
      document.documentElement.style.setProperty("--cursor-active", "0");
      return;
    }

    ensureGsapPlugins();
    const dot = dotRef.current;
    const ring = ringRef.current;
    const aura = auraRef.current;
    const canvas = canvasRef.current;
    if (!dot || !ring || !aura || !canvas) return;

    const ctx2d = canvas.getContext("2d");
    document.documentElement.classList.add("iconova-cursor-active");

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      if (ctx2d) {
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resizeCanvas();

    const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const dotPos = { x: pointer.x, y: pointer.y };
    const ringPos = { x: pointer.x, y: pointer.y };
    const auraPos = { x: pointer.x, y: pointer.y };
    const prevRing = { x: pointer.x, y: pointer.y };

    let activeMode: CursorMode = "default";
    let activeEl: HTMLElement | null = null;
    let isVisible = false;
    let frameTick = 0;
    let pressScale = 1;

    const particles: CursorParticle[] = [];

    const spawnParticle = (
      x: number,
      y: number,
      shape: CursorParticle["shape"],
      speedBias = 1,
    ) => {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 1.1) * speedBias;
      particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 0.25,
        size: shape === "diamond" ? 3.2 : 1.6 + Math.random() * 1.8,
        life: 0,
        maxLife: shape === "diamond" ? 36 : 26,
        color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
        shape,
        rot: Math.random() * Math.PI,
      });
    };

    const setDotX = gsap.quickSetter(dot, "x", "px");
    const setDotY = gsap.quickSetter(dot, "y", "px");
    const setRingX = gsap.quickSetter(ring, "x", "px");
    const setRingY = gsap.quickSetter(ring, "y", "px");
    const setRingScaleX = gsap.quickSetter(ring, "scaleX");
    const setRingScaleY = gsap.quickSetter(ring, "scaleY");
    const setRingRot = gsap.quickSetter(ring, "rotation", "deg");
    const setAuraX = gsap.quickSetter(aura, "x", "px");
    const setAuraY = gsap.quickSetter(aura, "y", "px");

    const tick = (_time: number, deltaTime: number) => {
      const dtFactor = Math.min(deltaTime / 16.667, 2.5);
      frameTick++;

      // Determine magnetic attraction target if active element supports it
      let targetX = pointer.x;
      let targetY = pointer.y;

      if (activeEl && MODE_SPECS[activeMode].magnetic) {
        const rect = activeEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        targetX = pointer.x + (cx - pointer.x) * 0.34;
        targetY = pointer.y + (cy - pointer.y) * 0.34;
      }

      // Independent multi-layer lerp interpolation
      const dotLerp = 1 - Math.pow(1 - 0.45, dtFactor);
      const ringLerp = 1 - Math.pow(1 - 0.17, dtFactor);
      const auraLerp = 1 - Math.pow(1 - 0.085, dtFactor);

      dotPos.x += (targetX - dotPos.x) * dotLerp;
      dotPos.y += (targetY - dotPos.y) * dotLerp;

      ringPos.x += (targetX - ringPos.x) * ringLerp;
      ringPos.y += (targetY - ringPos.y) * ringLerp;

      auraPos.x += (pointer.x - auraPos.x) * auraLerp;
      auraPos.y += (pointer.y - auraPos.y) * auraLerp;

      // Velocity tracking & Vision-Pro-inspired 3D stretch / depth compression
      const vx = ringPos.x - prevRing.x;
      const vy = ringPos.y - prevRing.y;
      prevRing.x = ringPos.x;
      prevRing.y = ringPos.y;
      const speed = Math.hypot(vx, vy);

      setDotX(dotPos.x);
      setDotY(dotPos.y);
      setRingX(ringPos.x);
      setRingY(ringPos.y);
      setAuraX(auraPos.x);
      setAuraY(auraPos.y);

      if (activeMode === "default") {
        const stretch = Math.min(speed * 0.011, 0.32);
        const depthBoost = Math.min(speed * 0.004, 0.14);
        const angle = speed > 0.6 ? (Math.atan2(vy, vx) * 180) / Math.PI : 0;
        const breath = 1 + Math.sin(frameTick * 0.05) * 0.04;
        setRingScaleX((1 + stretch + depthBoost) * breath * pressScale);
        setRingScaleY((1 - stretch * 0.45 + depthBoost) * breath * pressScale);
        setRingRot(angle);
      } else {
        setRingScaleX(pressScale);
        setRingScaleY(pressScale);
        setRingRot(0);
      }

      // Broadcast cursor light coords for global proximity glow
      if (isVisible) {
        document.documentElement.style.setProperty(
          "--cursor-x",
          `${auraPos.x.toFixed(1)}px`,
        );
        document.documentElement.style.setProperty(
          "--cursor-y",
          `${auraPos.y.toFixed(1)}px`,
        );
        document.documentElement.style.setProperty("--cursor-active", "1");
      }

      // Layer 4: Optimized Interactive Particle System
      if (isVisible) {
        if (activeMode === "card" && frameTick % 4 === 0) {
          spawnParticle(
            ringPos.x,
            ringPos.y,
            frameTick % 8 === 0 ? "diamond" : "spark",
            1.2,
          );
        } else if (speed > 8 && frameTick % 3 === 0) {
          spawnParticle(dotPos.x, dotPos.y, "dot", 0.7);
        }
      }

      if (ctx2d) {
        ctx2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += dtFactor;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dtFactor;
          p.y += p.vy * dtFactor;
          p.vx *= 0.96;
          p.vy *= 0.96;

          const alpha = Math.max(0, 1 - p.life / p.maxLife) * 0.85;
          ctx2d.save();
          ctx2d.globalAlpha = alpha;
          ctx2d.fillStyle = p.color;
          ctx2d.translate(p.x, p.y);
          if (p.shape === "diamond") {
            ctx2d.rotate(p.rot + p.life * 0.04);
            ctx2d.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          } else {
            ctx2d.beginPath();
            ctx2d.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx2d.fill();
          }
          ctx2d.restore();
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!isVisible) {
        isVisible = true;
        setVisible(true);
      }

      const resolved = resolveTargetContext(e.target);
      activeEl = resolved.el;
      if (resolved.mode !== activeMode) {
        activeMode = resolved.mode;
        setMode(resolved.mode);
        if (resolved.mode === "card") {
          for (let i = 0; i < 4; i++) {
            spawnParticle(pointer.x, pointer.y, i % 2 === 0 ? "diamond" : "spark", 1.5);
          }
        }
      }
    };

    const onLeave = () => {
      isVisible = false;
      setVisible(false);
      document.documentElement.style.setProperty("--cursor-active", "0");
    };

    const onDown = () => {
      pressScale = 0.86;
      for (let i = 0; i < 4; i++) {
        spawnParticle(pointer.x, pointer.y, "spark", 1.6);
      }
    };

    const onUp = () => {
      pressScale = 1;
    };

    gsap.ticker.add(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resizeCanvas, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });

    return () => {
      gsap.ticker.remove(tick);
      document.documentElement.classList.remove("iconova-cursor-active");
      document.documentElement.style.setProperty("--cursor-active", "0");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  const hasLabel = MODE_SPECS[mode].label.length > 0;
  const lightLabelColor =
    mode === "button" || mode === "external"
      ? "text-white dark:text-[#0B0B10]"
      : "text-white";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[95] transition-opacity duration-200 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Layer 3: Animated Dynamic Glow Aura */}
      <div
        ref={auraRef}
        className="fixed top-0 left-0 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 blur-2xl will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(139,92,246,0.18) 45%, transparent 74%)",
        }}
      />

      {/* Layer 4: Interactive Mini Particle & Fragment Canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 h-full w-full" />

      {/* Layer 2: Trailing Morphing Ring / Label Pill */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 flex h-[30px] w-[30px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-violet-500/45 shadow-[0_10px_30px_rgba(124,58,237,0.28)] backdrop-blur-md will-change-transform"
      >
        <span
          ref={labelRef}
          className={`font-mono text-[10px] font-bold tracking-[0.14em] select-none ${
            hasLabel ? `opacity-100 ${lightLabelColor}` : "opacity-0"
          }`}
        >
          {MODE_SPECS[mode].label}
        </span>
      </div>

      {/* Layer 1: Ultra-precise Center Orb */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-cyan-400 via-violet-500 to-fuchsia-400 shadow-[0_0_14px_rgba(56,189,248,0.95)] will-change-transform"
      />
    </div>
  );
}
