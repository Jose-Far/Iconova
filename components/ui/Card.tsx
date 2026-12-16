import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glowColor?: string;
  children: ReactNode;
}

export function Card({ glowColor, className, style, children, ...props }: CardProps) {
  const glowStyle: CSSProperties = glowColor
    ? {
        ...style,
        boxShadow: `0 18px 42px -18px ${glowColor}44, var(--shadow-glass)`,
      }
    : style ?? {};

  return (
    <div
      style={glowStyle}
      className={cn(
        "glass-panel rounded-2xl border p-4 transition duration-200",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
