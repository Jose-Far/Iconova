import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "neutral" | "violet" | "success" | "amber" | "glass";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    "border border-slate-200 bg-slate-100 text-slate-700 dark:border-white/12 dark:bg-white/8 dark:text-slate-200",
  violet:
    "border border-violet-500/30 bg-violet-500/12 text-violet-800 dark:text-violet-200",
  success:
    "border border-emerald-500/30 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200",
  amber:
    "border border-amber-500/30 bg-amber-500/12 text-amber-800 dark:text-amber-200",
  glass:
    "glass-panel border text-slate-700 dark:text-slate-200",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: ReactNode;
}

export function Badge({
  variant = "neutral",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold tracking-tight",
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
