"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { EASES, gsap } from "@/lib/motion/gsap-config";
import { useMagneticButton, useReducedMotion } from "@/lib/motion/hooks";
import { useToast } from "./Toast";

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  toastMessage?: string;
  className?: string;
}

function copyWithFallback(value: string): boolean {
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  let success = false;
  try {
    success = document.execCommand("copy");
  } catch {
    success = false;
  }
  document.body.removeChild(textarea);
  return success;
}

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied!",
  toastMessage = "Attribution snippet copied to clipboard",
  className = "",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = useReducedMotion();
  useMagneticButton(btnRef, { strength: 0.2, scale: 1.04 });
  const { showToast } = useToast();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    let ok = false;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        ok = copyWithFallback(text);
      }
    } else {
      ok = copyWithFallback(text);
    }

    if (ok) {
      setCopied(true);
      showToast(toastMessage, "success");
      if (!reducedMotion && btnRef.current) {
        gsap.fromTo(
          btnRef.current,
          { scale: 0.94 },
          { scale: 1, duration: 0.45, ease: EASES.elasticSubtle },
        );
      }
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    }
  }, [reducedMotion, showToast, text, toastMessage]);

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleCopy}
      data-cursor="button"
      aria-label={copied ? copiedLabel : `${label} attribution snippet`}
      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
        copied
          ? "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/40 dark:text-emerald-300"
          : "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm hover:from-violet-500 hover:to-blue-500"
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copiedLabel}</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
