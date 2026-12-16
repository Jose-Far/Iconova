"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let pluginsRegistered = false;

/**
 * Registers GSAP plugins once on the client in an SSR-safe manner.
 */
export function ensureGsapPlugins(): typeof gsap {
  if (typeof window !== "undefined" && !pluginsRegistered) {
    gsap.registerPlugin(ScrollTrigger);
    pluginsRegistered = true;
  }
  return gsap;
}

export const EASES = {
  expoOut: "expo.out",
  quartOut: "power4.out",
  smoothInOut: "power3.inOut",
  elasticSubtle: "elastic.out(1, 0.72)",
  backSubtle: "back.out(1.4)",
} as const;

export const DURATIONS = {
  instant: 0.18,
  fast: 0.36,
  base: 0.68,
  cinematic: 1.05,
} as const;

export interface MotionCapabilities {
  reducedMotion: boolean;
  finePointer: boolean;
  lowPower: boolean;
}

export function getMotionCapabilities(): MotionCapabilities {
  if (typeof window === "undefined") {
    return { reducedMotion: false, finePointer: false, lowPower: false };
  }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine) and (hover: hover)").matches;
  const cores =
    typeof navigator !== "undefined" && typeof navigator.hardwareConcurrency === "number"
      ? navigator.hardwareConcurrency
      : 8;
  return {
    reducedMotion,
    finePointer,
    lowPower: cores <= 2,
  };
}

export interface Tilt3DPhysicsOptions {
  maxTilt?: number;
  liftY?: number;
  scale?: number;
}

/**
 * Attaches GPU-accelerated 3D tilt, lift, and cursor-tracked specular glow to cards.
 */
export function attachTilt3DPhysics(
  el: HTMLElement,
  options: Tilt3DPhysicsOptions = {},
): () => void {
  const { reducedMotion, finePointer } = getMotionCapabilities();
  if (reducedMotion || !finePointer) {
    return () => {};
  }

  ensureGsapPlugins();
  const maxTilt = options.maxTilt ?? 8;
  const liftY = options.liftY ?? -6;
  const hoverScale = options.scale ?? 1.02;

  gsap.set(el, { transformPerspective: 900, transformStyle: "preserve-3d" });
  const rotXTo = gsap.quickTo(el, "rotateX", { duration: 0.38, ease: EASES.quartOut });
  const rotYTo = gsap.quickTo(el, "rotateY", { duration: 0.38, ease: EASES.quartOut });

  const handleMove = (e: PointerEvent) => {
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    rotXTo(-ny * maxTilt * 2);
    rotYTo(nx * maxTilt * 2);

    el.style.setProperty("--spotlight-x", `${((nx + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--spotlight-y", `${((ny + 0.5) * 100).toFixed(1)}%`);
    const angle = Math.atan2(ny, nx) * (180 / Math.PI) + 135;
    el.style.setProperty("--gloss-angle", `${angle.toFixed(1)}deg`);
  };

  const handleEnter = () => {
    el.style.setProperty("--spotlight-opacity", "1");
    gsap.to(el, {
      y: liftY,
      scale: hoverScale,
      duration: 0.4,
      ease: EASES.quartOut,
      overwrite: "auto",
    });
  };

  const handleLeave = () => {
    el.style.setProperty("--spotlight-opacity", "0");
    rotXTo(0);
    rotYTo(0);
    gsap.to(el, {
      y: 0,
      scale: 1,
      duration: 0.7,
      ease: EASES.elasticSubtle,
      overwrite: "auto",
    });
  };

  el.addEventListener("pointermove", handleMove);
  el.addEventListener("pointerenter", handleEnter);
  el.addEventListener("pointerleave", handleLeave);

  return () => {
    el.removeEventListener("pointermove", handleMove);
    el.removeEventListener("pointerenter", handleEnter);
    el.removeEventListener("pointerleave", handleLeave);
    gsap.set(el, { clearProps: "transform,rotateX,rotateY,y,scale" });
  };
}

export interface CounterAnimationOptions {
  duration?: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  triggerEl?: HTMLElement;
}

/**
 * ScrollTrigger-activated GSAP numeric counter animation.
 */
export function runCounterAnimation(
  el: HTMLElement,
  target: number,
  options: CounterAnimationOptions = {},
): () => void {
  const { reducedMotion } = getMotionCapabilities();
  const suffix = options.suffix ?? "";
  const prefix = options.prefix ?? "";
  const decimals = options.decimals ?? 0;

  const formatValue = (val: number) => {
    const formatted =
      decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString("en-US");
    return `${prefix}${formatted}${suffix}`;
  };

  if (reducedMotion) {
    el.textContent = formatValue(target);
    return () => {};
  }

  ensureGsapPlugins();
  const state = { value: 0 };
  el.textContent = formatValue(0);

  const tween = gsap.to(state, {
    value: target,
    duration: options.duration ?? 1.5,
    ease: EASES.expoOut,
    scrollTrigger: {
      trigger: options.triggerEl ?? el,
      start: "top 86%",
      once: true,
    },
    onUpdate: () => {
      el.textContent = formatValue(state.value);
    },
  });

  return () => {
    tween.scrollTrigger?.kill();
    tween.kill();
  };
}

export { gsap, ScrollTrigger };
