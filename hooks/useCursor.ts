"use client";

import { useEffect, useRef, type RefObject } from "react";
import { CursorEngine } from "@/lib/cursor-engine";
import { useFinePointer, useReducedMotion } from "@/lib/motion/hooks";

export interface PremiumCursorRefs {
  root: RefObject<HTMLDivElement | null>;
  dot: RefObject<HTMLDivElement | null>;
  ring: RefObject<HTMLDivElement | null>;
  label: RefObject<HTMLDivElement | null>;
  aura: RefObject<HTMLDivElement | null>;
  auraCore: RefObject<HTMLDivElement | null>;
  ambient: RefObject<HTMLDivElement | null>;
  orbit: RefObject<HTMLDivElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  feedback: RefObject<HTMLDivElement | null>;
}

export interface UseCursorResult {
  enabled: boolean;
  reducedMotion: boolean;
  engineRef: RefObject<CursorEngine | null>;
}

/**
 * Boots the premium cursor engine on capable pointers only.
 *
 * - No React state updates on mousemove (the engine writes transforms directly).
 * - Automatically disabled for touch/coarse pointers.
 * - Respects `prefers-reduced-motion` by leaving the native cursor untouched.
 */
export function useCursor(refs: PremiumCursorRefs): UseCursorResult {
  const finePointer = useFinePointer();
  const reducedMotion = useReducedMotion();
  const enabled = finePointer && !reducedMotion;
  const engineRef = useRef<CursorEngine | null>(null);

  const { root, dot, ring, label, aura, auraCore, ambient, orbit, canvas, feedback } =
    refs;

  useEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove("iconova-cursor-active");
      return;
    }

    const elements = {
      root: root.current,
      dot: dot.current,
      ring: ring.current,
      label: label.current,
      aura: aura.current,
      auraCore: auraCore.current,
      ambient: ambient.current,
      orbit: orbit.current,
      canvas: canvas.current,
      feedback: feedback.current,
    };

    if (
      !elements.root ||
      !elements.dot ||
      !elements.ring ||
      !elements.label ||
      !elements.aura ||
      !elements.auraCore ||
      !elements.ambient ||
      !elements.orbit ||
      !elements.canvas ||
      !elements.feedback
    ) {
      return;
    }

    const engine = new CursorEngine({
      elements: {
        root: elements.root,
        dot: elements.dot,
        ring: elements.ring,
        label: elements.label,
        aura: elements.aura,
        auraCore: elements.auraCore,
        ambient: elements.ambient,
        orbit: elements.orbit,
        canvas: elements.canvas,
        feedback: elements.feedback,
      },
    });

    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [
    enabled,
    root,
    dot,
    ring,
    label,
    aura,
    auraCore,
    ambient,
    orbit,
    canvas,
    feedback,
  ]);

  return { enabled, reducedMotion, engineRef };
}
