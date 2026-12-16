"use client";

import { useRef } from "react";
import { useCursor } from "@/hooks/useCursor";

/**
 * ICONOVA Premium Cursor.
 *
 * Four independently-interpolated layers:
 *  1. precision dot
 *  2. spring-trailing morphing ring + contextual label
 *  3. dual glow aura + ambient scene light
 *  4. canvas trail & pooled particle effects
 *
 * The DOM is static — all movement is written by the GSAP engine.
 */
export function PremiumCursor() {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const aura = useRef<HTMLDivElement>(null);
  const auraCore = useRef<HTMLDivElement>(null);
  const ambient = useRef<HTMLDivElement>(null);
  const orbit = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const feedback = useRef<HTMLDivElement>(null);

  const { enabled } = useCursor({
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
  });

  if (!enabled) return null;

  return (
    <div
      ref={root}
      aria-hidden="true"
      role="presentation"
      className="pc-root"
      data-visible="false"
      data-mode="default"
      data-has-label="false"
      data-pressed="false"
      data-dragging="false"
    >
      {/* Layer 3 — ambient scene light */}
      <div ref={ambient} className="pc-ambient pc-layer" />

      {/* Layer 3 — animated glow aura */}
      <div ref={aura} className="pc-aura pc-layer" />
      <div ref={auraCore} className="pc-aura-core pc-layer" />

      {/* Layer 4 — trail & particles */}
      <canvas ref={canvas} className="pc-canvas" aria-hidden="true" />

      {/* Layer 2 — morphing ring */}
      <div ref={ring} className="pc-ring pc-layer">
        <span className="pc-ring-inner" aria-hidden="true" />
        <span className="pc-ring-gloss" aria-hidden="true" />
        <span className="pc-ring-edge" aria-hidden="true" />

        <span ref={orbit} className="pc-orbit" aria-hidden="true">
          <span className="pc-orbit-line pc-orbit-line--outer" />
          <span className="pc-orbit-line pc-orbit-line--inner" />
          <span className="pc-axis pc-axis--x" />
          <span className="pc-axis pc-axis--y" />
          <span className="pc-compass pc-compass--n" />
          <span className="pc-compass pc-compass--e" />
          <span className="pc-compass pc-compass--s" />
          <span className="pc-compass pc-compass--w" />
        </span>
      </div>

      {/* Contextual mode label (never scaled by the ring morph) */}
      <div ref={label} className="pc-label pc-layer" />

      {/* Layer 1 — ultra-precise orb */}
      <div ref={dot} className="pc-dot pc-layer" />

      {/* Click feedback layer */}
      <div ref={feedback} className="pc-feedback" aria-hidden="true" />
    </div>
  );
}
