"use client";

import { useRef, useState } from "react";
import { saveAs } from "file-saver";
import { Download, Loader2 } from "lucide-react";
import { EASES, gsap } from "@/lib/motion/gsap-config";
import { useMagneticButton, useReducedMotion } from "@/lib/motion/hooks";
import { SITE_NAME } from "@/lib/site";
import { useToast } from "./Toast";

interface DownloadButtonProps {
  pngUrl?: string;
  fileUrl?: string;
  fileExtension?: string;
  label?: string;
  variant?: "primary" | "secondary";
  slug: string;
  name: string;
}

export function DownloadButton({
  pngUrl,
  fileUrl,
  fileExtension = "png",
  label,
  variant = "primary",
  slug,
  name,
}: DownloadButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = useReducedMotion();
  useMagneticButton(btnRef, { strength: 0.25, scale: 1.03 });
  const { showToast } = useToast();

  const targetUrl = fileUrl ?? pngUrl ?? "";
  const ext = fileExtension.toLowerCase();
  const fileName = `${slug}.${ext}`;
  const buttonLabel = label ?? `Download ${ext.toUpperCase()}`;

  const handleDownload = async () => {
    if (!targetUrl) return;
    setDownloading(true);
    try {
      const response = await fetch(targetUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch ${targetUrl}`);
      }
      const blob = await response.blob();
      saveAs(blob, fileName);
      showToast(
        `Downloaded ${fileName} from ${SITE_NAME} — remember to credit!`,
        "success",
      );
      if (!reducedMotion && btnRef.current) {
        gsap.fromTo(
          btnRef.current,
          { scale: 0.95 },
          { scale: 1, duration: 0.48, ease: EASES.elasticSubtle },
        );
      }
    } catch {
      const link = document.createElement("a");
      link.href = targetUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`Started download for ${name} ${ext.toUpperCase()}`, "info");
    } finally {
      setDownloading(false);
    }
  };

  const buttonClasses =
    variant === "secondary"
      ? "inline-flex items-center justify-center gap-2 rounded-2xl border border-neutral-200 bg-white px-5 py-3.5 text-sm font-semibold text-neutral-900 shadow-xs transition hover:-translate-y-0.5 hover:border-violet-400/60 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:hover:translate-y-0 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-violet-500/60 dark:hover:text-violet-300"
      : "inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:-translate-y-0.5 hover:from-violet-500 hover:to-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:hover:translate-y-0";

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleDownload}
      disabled={downloading || !targetUrl}
      data-cursor="download"
      className={buttonClasses}
    >
      {downloading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Download className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{downloading ? `Preparing ${ext.toUpperCase()}...` : buttonLabel}</span>
    </button>
  );
}
