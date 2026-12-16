"use client";

import {
  useRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import Link, { type LinkProps } from "next/link";
import { useMagneticButton } from "@/lib/motion/hooks";

interface MagneticBaseProps {
  children: ReactNode;
  className?: string;
  strength?: number;
  scale?: number;
  cursorMode?: "button" | "link" | "download" | "external";
}

type MagneticButtonProps = MagneticBaseProps & ButtonHTMLAttributes<HTMLButtonElement>;

export function MagneticButton({
  children,
  className = "",
  strength = 0.25,
  scale = 1.03,
  cursorMode = "button",
  type = "button",
  ...props
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  useMagneticButton(ref, { strength, scale });

  return (
    <button
      ref={ref}
      type={type}
      data-cursor={cursorMode}
      className={`group/mag relative overflow-hidden ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/mag:opacity-100"
        style={{
          background:
            "radial-gradient(circle 90px at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.22), transparent 70%)",
        }}
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}

type MagneticAnchorProps = MagneticBaseProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    external?: boolean;
  };

export function MagneticLink({
  children,
  className = "",
  strength = 0.25,
  scale = 1.03,
  cursorMode,
  external = false,
  href,
  ...props
}: MagneticAnchorProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  useMagneticButton(ref, { strength, scale });
  const resolvedCursorMode = cursorMode ?? (external ? "external" : "button");

  const glowLayer = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/mag:opacity-100"
      style={{
        background:
          "radial-gradient(circle 90px at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.2), transparent 70%)",
      }}
    />
  );

  if (external || href.startsWith("#") || href.startsWith("http")) {
    return (
      <a
        ref={ref}
        href={href}
        data-cursor={resolvedCursorMode}
        className={`group/mag relative overflow-hidden ${className}`}
        {...props}
      >
        {glowLayer}
        <span className="relative z-10 inline-flex items-center justify-center gap-2">
          {children}
        </span>
      </a>
    );
  }

  return (
    <Link
      ref={ref}
      href={href as LinkProps["href"]}
      data-cursor={resolvedCursorMode}
      className={`group/mag relative overflow-hidden ${className}`}
      {...props}
    >
      {glowLayer}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </Link>
  );
}
