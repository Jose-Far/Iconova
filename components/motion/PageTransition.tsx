"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { EASES, ensureGsapPlugins, gsap } from "@/lib/motion/gsap-config";
import { useReducedMotion } from "@/lib/motion/hooks";

const ROUTE_ORDER = [
  "/",
  "/icons",
  "/icons-2d",
  "/categories",
  "/credits",
  "/license",
  "/about",
];

function getRouteIndex(pathname: string): number {
  const exact = ROUTE_ORDER.findIndex((prefix) =>
    prefix === "/" ? pathname === "/" : pathname.startsWith(prefix),
  );
  return exact === -1 ? 99 : exact;
}

export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const prevPathRef = useRef<string>(pathname);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || reducedMotion) return;

    const prevPath = prevPathRef.current;
    if (prevPath === pathname) return;

    const prevIdx = getRouteIndex(prevPath);
    const nextIdx = getRouteIndex(pathname);
    const direction = nextIdx >= prevIdx ? 1 : -1;
    prevPathRef.current = pathname;

    ensureGsapPlugins();
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        {
          opacity: 0,
          y: 12 * direction,
          scale: 0.992,
          filter: "blur(8px)",
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: "blur(0px)",
          duration: 0.44,
          ease: EASES.expoOut,
          clearProps: "transform,filter,opacity",
        },
      );
    }, el);

    return () => ctx.revert();
  }, [pathname, reducedMotion]);

  return (
    <div ref={containerRef} className="will-change-[transform,opacity,filter]">
      {children}
    </div>
  );
}
