"use client";

import { useRef, type ReactNode } from "react";
import { useScrollReveal, type ScrollRevealVariant } from "@/lib/motion/hooks";

interface ScrollRevealSectionProps {
  children: ReactNode;
  className?: string;
  variant?: ScrollRevealVariant;
  staggerSelector?: string;
  delay?: number;
  start?: string;
}

export function ScrollRevealSection({
  children,
  className = "",
  variant = "rise",
  staggerSelector,
  delay = 0,
  start = "top 86%",
}: ScrollRevealSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollReveal(ref, { variant, staggerSelector, delay, start });

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
