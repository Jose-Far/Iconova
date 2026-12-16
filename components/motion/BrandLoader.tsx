"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { EASES, ensureGsapPlugins, gsap } from "@/lib/motion/gsap-config";
import { useReducedMotion } from "@/lib/motion/hooks";
import { SITE_NAME } from "@/lib/site";

const LOADER_SESSION_KEY = "iconova-intro-seen";

const ORBIT_PARTICLES = [
  { x: -72, y: -44, color: "bg-cyan-400" },
  { x: 76, y: -38, color: "bg-violet-400" },
  { x: -84, y: 24, color: "bg-blue-400" },
  { x: 82, y: 34, color: "bg-fuchsia-400" },
  { x: 0, y: -82, color: "bg-sky-300" },
  { x: 0, y: 78, color: "bg-indigo-400" },
];

export function BrandLoader() {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.sessionStorage.getItem(LOADER_SESSION_KEY) !== "1";
    } catch {
      return false;
    }
  });

  const overlayRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLSpanElement>(null);
  const particlesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) return;
    if (reducedMotion) {
      try {
        window.sessionStorage.setItem(LOADER_SESSION_KEY, "1");
      } catch {
        // Ignore storage restrictions
      }
      const id = window.requestAnimationFrame(() => setVisible(false));
      return () => window.cancelAnimationFrame(id);
    }

    ensureGsapPlugins();
    const overlay = overlayRef.current;
    const logo = logoRef.current;
    const wordmark = wordmarkRef.current;
    const particles = particlesRef.current;
    if (!overlay || !logo || !wordmark || !particles) return;

    try {
      window.sessionStorage.setItem(LOADER_SESSION_KEY, "1");
    } catch {
      // Ignore storage restrictions
    }

    const ctx = gsap.context(() => {
      const dots = particles.querySelectorAll("[data-loader-particle]");
      const tl = gsap.timeline({
        onComplete: () => {
          setVisible(false);
        },
      });

      tl.fromTo(
        dots,
        { opacity: 0, scale: 0.4 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.22,
          stagger: 0.03,
          ease: EASES.quartOut,
        },
      )
        .to(
          dots,
          {
            x: 0,
            y: 0,
            scale: 0.2,
            opacity: 0,
            duration: 0.34,
            ease: EASES.expoOut,
          },
          "-=0.05",
        )
        .fromTo(
          logo,
          { opacity: 0, scale: 0.65, rotate: -14, filter: "blur(10px)" },
          {
            opacity: 1,
            scale: 1,
            rotate: 0,
            filter: "blur(0px)",
            duration: 0.38,
            ease: EASES.expoOut,
          },
          "-=0.26",
        )
        .fromTo(
          wordmark,
          { opacity: 0, y: 10, letterSpacing: "0.35em" },
          {
            opacity: 1,
            y: 0,
            letterSpacing: "0.22em",
            duration: 0.28,
            ease: EASES.quartOut,
          },
          "-=0.22",
        )
        .to(overlay, {
          opacity: 0,
          scale: 1.03,
          filter: "blur(8px)",
          duration: 0.32,
          delay: 0.14,
          ease: EASES.smoothInOut,
        });
    }, overlay);

    return () => ctx.revert();
  }, [reducedMotion, visible]);

  if (!visible || reducedMotion) {
    return null;
  }

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#06060C] text-white"
    >
      <div className="relative flex items-center justify-center">
        <div
          ref={particlesRef}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          {ORBIT_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              data-loader-particle
              style={{ transform: `translate(${p.x}px, ${p.y}px)` }}
              className={`absolute h-2 w-2 rounded-full blur-[0.5px] ${p.color}`}
            />
          ))}
        </div>

        <div
          ref={logoRef}
          className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-white/15 bg-[#090914] p-1.5 shadow-[0_0_50px_rgba(124,58,237,0.45)]"
        >
          <Image
            src="/brand/iconova-logo.png"
            alt=""
            width={80}
            height={80}
            priority
            className="h-full w-full rounded-xl object-cover"
          />
        </div>
      </div>

      <span
        ref={wordmarkRef}
        className="mt-5 font-mono text-xs font-semibold tracking-[0.22em] text-neutral-300"
      >
        {SITE_NAME}
      </span>
    </div>
  );
}
