"use client";

import {
  useEffect,
  useSyncExternalStore,
  type DependencyList,
  type RefObject,
} from "react";
import {
  attachTilt3DPhysics,
  DURATIONS,
  EASES,
  ensureGsapPlugins,
  gsap,
  runCounterAnimation,
  type CounterAnimationOptions,
  type Tilt3DPhysicsOptions,
} from "./gsap-config";
import {
  attachMagneticPhysics,
  type MagneticPhysicsOptions,
} from "@/lib/magnetic";

function subscribeMediaQuery(query: string, callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia(query);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

/**
 * Reactive prefers-reduced-motion hook using useSyncExternalStore (hydration-safe).
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => subscribeMediaQuery("(prefers-reduced-motion: reduce)", cb),
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/**
 * Detects desktop fine pointer + hover capability for custom cursor and magnetic physics.
 */
export function useFinePointer(): boolean {
  return useSyncExternalStore(
    (cb) => subscribeMediaQuery("(pointer: fine) and (hover: hover)", cb),
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine) and (hover: hover)").matches,
    () => false,
  );
}

/**
 * Memory-safe GSAP context hook that automatically cleans up timelines and ScrollTriggers.
 */
export function useGsapContext<T extends HTMLElement>(
  scopeRef: RefObject<T | null>,
  setup: (ctx: gsap.Context) => void,
  deps: DependencyList = [],
): void {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;
    ensureGsapPlugins();
    const ctx = gsap.context((self) => {
      setup(self);
    }, scope);
    return () => {
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Attaches spring magnetic cursor pull to any button or interactive element ref.
 */
export function useMagneticButton<T extends HTMLElement>(
  ref: RefObject<T | null>,
  options: MagneticPhysicsOptions = {},
): void {
  const reducedMotion = useReducedMotion();
  const finePointer = useFinePointer();
  const strength = options.strength;
  const scale = options.scale;
  const glow = options.glow;

  useEffect(() => {
    if (reducedMotion || !finePointer) return;
    const el = ref.current;
    if (!el) return;
    return attachMagneticPhysics(el, { strength, scale, glow });
  }, [ref, reducedMotion, finePointer, strength, scale, glow]);
}

/**
 * Attaches GSAP 3D micro-tilt, elastic lift, and spotlight highlight to icon cards.
 */
export function useCardTilt3D<T extends HTMLElement>(
  ref: RefObject<T | null>,
  options: Tilt3DPhysicsOptions = {},
): void {
  const reducedMotion = useReducedMotion();
  const finePointer = useFinePointer();
  const maxTilt = options.maxTilt;
  const liftY = options.liftY;
  const scale = options.scale;

  useEffect(() => {
    if (reducedMotion || !finePointer) return;
    const el = ref.current;
    if (!el) return;
    return attachTilt3DPhysics(el, { maxTilt, liftY, scale });
  }, [ref, reducedMotion, finePointer, maxTilt, liftY, scale]);
}

export type ScrollRevealVariant = "rise" | "blur" | "scale-lift" | "depth-stagger";

export interface ScrollRevealOptions {
  variant?: ScrollRevealVariant;
  delay?: number;
  staggerSelector?: string;
  start?: string;
}

/**
 * Declarative ScrollTrigger reveal hook with distinct motion choreography variants.
 */
export function useScrollReveal<T extends HTMLElement>(
  ref: RefObject<T | null>,
  options: ScrollRevealOptions = {},
): void {
  const reducedMotion = useReducedMotion();
  const variant = options.variant ?? "rise";
  const delay = options.delay ?? 0;
  const staggerSelector = options.staggerSelector;
  const start = options.start ?? "top 86%";

  useEffect(() => {
    if (reducedMotion) return;
    const el = ref.current;
    if (!el) return;

    ensureGsapPlugins();
    const ctx = gsap.context(() => {
      const targets = staggerSelector ? el.querySelectorAll(staggerSelector) : el;
      const fromVars: gsap.TweenVars =
        variant === "blur"
          ? { opacity: 0, y: 20, filter: "blur(10px)" }
          : variant === "scale-lift"
            ? { opacity: 0, y: 26, scale: 0.94 }
            : variant === "depth-stagger"
              ? { opacity: 0, y: 32, rotateX: 8, transformPerspective: 900 }
              : { opacity: 0, y: 24 };

      const toVars: gsap.TweenVars = {
        opacity: 1,
        y: 0,
        scale: 1,
        rotateX: 0,
        filter: "blur(0px)",
        duration: DURATIONS.base,
        delay,
        stagger: staggerSelector ? 0.08 : 0,
        ease: EASES.expoOut,
        clearProps: "transform,filter",
        scrollTrigger: {
          trigger: el,
          start,
          once: true,
        },
      };

      gsap.fromTo(targets, fromVars, toVars);
    }, el);

    return () => ctx.revert();
  }, [ref, reducedMotion, variant, delay, staggerSelector, start]);
}

/**
 * Scroll-activated animated number counter hook.
 */
export function useAnimatedCounter<T extends HTMLElement>(
  ref: RefObject<T | null>,
  target: number,
  options: CounterAnimationOptions = {},
): void {
  const reducedMotion = useReducedMotion();
  const duration = options.duration;
  const prefix = options.prefix;
  const suffix = options.suffix;
  const decimals = options.decimals;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return runCounterAnimation(el, target, {
      duration,
      prefix,
      suffix,
      decimals,
    });
  }, [ref, target, reducedMotion, duration, prefix, suffix, decimals]);
}
