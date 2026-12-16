"use client";

import { useRef, useState } from "react";
import { useScrollReveal } from "@/lib/motion/hooks";
import { getAttributionHtml, getAttributionText, SITE_NAME } from "@/lib/site";
import { CopyButton } from "./CopyButton";

type IntegrationTab = "nextjs" | "html" | "attribution";

export function QuickIntegration() {
  const sectionRef = useRef<HTMLElement>(null);
  useScrollReveal(sectionRef, { variant: "blur", start: "top 84%" });
  const [tab, setTab] = useState<IntegrationTab>("nextjs");

  const codeMap: Record<IntegrationTab, { filename: string; code: string }> = {
    nextjs: {
      filename: "app/components/FeatureHero.tsx",
      code: `import Image from "next/image";

export function FeatureHero() {
  return (
    <section className="flex flex-col items-center gap-4">
      <Image
        src="/downloads/rocket.png"
        alt="3D rocket icon, clay style, transparent PNG"
        width={180}
        height={180}
        priority
      />
      <footer className="text-xs opacity-70">
        ${getAttributionHtml()}
      </footer>
    </section>
  );
}`,
    },
    html: {
      filename: "index.html",
      code: `<figure>
  <img
    src="/downloads/rocket.png"
    alt="3D rocket icon, clay style, transparent PNG"
    width="180"
    height="180"
  />
  <figcaption>
    ${getAttributionHtml()}
  </figcaption>
</figure>`,
    },
    attribution: {
      filename: "ATTRIBUTION.txt",
      code: `# Required credit when using ${SITE_NAME} icons

HTML Link:
${getAttributionHtml()}

Plain Text (for slides, videos, Figma, or social posts):
${getAttributionText()}`,
    },
  };

  const active = codeMap[tab];
  const lines = active.code.split("\n");

  return (
    <section
      ref={sectionRef}
      id="quick-integration"
      aria-labelledby="quick-integration-heading"
      className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="text-center">
        <h2
          id="quick-integration-heading"
          className="text-2xl font-extrabold tracking-tight text-[#121212] sm:text-3xl dark:text-white"
        >
          Quick Integration
        </h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          Drop transparent PNGs into Next.js, plain HTML, or slide decks—credit stays one
          line.
        </p>

        <div className="mt-5 inline-flex rounded-full border border-neutral-200 bg-white p-1 dark:border-white/12 dark:bg-[#141414]">
          {(
            [
              { id: "nextjs", label: "Next.js" },
              { id: "html", label: "HTML" },
              { id: "attribution", label: "Attribution" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                tab === item.id
                  ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                  : "text-neutral-600 hover:text-[#121212] dark:text-neutral-400 dark:hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-3xl border border-neutral-200/90 bg-white shadow-sm dark:border-white/12 dark:bg-[#121212]">
        <div className="flex items-center justify-between border-b border-neutral-200/80 px-5 py-3 dark:border-white/10">
          <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
            {active.filename}
          </span>
          <CopyButton
            text={active.code}
            label="Copy code"
            toastMessage="Snippet copied to clipboard"
            className="!rounded-xl !px-3 !py-1.5"
          />
        </div>

        <div className="overflow-x-auto p-5 font-mono text-xs leading-6">
          {lines.map((line, idx) => (
            <div key={idx} className="flex gap-4">
              <span className="w-5 shrink-0 select-none text-right text-neutral-400 dark:text-neutral-600">
                {idx + 1}
              </span>
              <span className="whitespace-pre text-neutral-800 dark:text-neutral-200">
                {line || " "}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-neutral-200/80 bg-neutral-50 px-5 py-2.5 font-mono text-[11px] text-neutral-500 dark:border-white/10 dark:bg-[#0D0D0D] dark:text-neutral-400">
          <span>2000×2000 Transparent PNG</span>
          <span>Free with Attribution</span>
        </div>
      </div>
    </section>
  );
}
