"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Archive, Check, Eye, Layers, Sparkles } from "lucide-react";
import { getIconAltText, type IconItem } from "@/lib/sources";
import { useScrollReveal } from "@/lib/motion/hooks";
import { getAttributionHtml, getAttributionText, SITE_NAME } from "@/lib/site";
import { CopyButton } from "./CopyButton";
import { useToast } from "./Toast";
import { useTray } from "./TrayProvider";

interface BentoShowcaseProps {
  icons: IconItem[];
}

type ExportTab = "attribution" | "react" | "html" | "text";

export function BentoShowcase({ icons }: BentoShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  useScrollReveal(sectionRef, {
    variant: "scale-lift",
    staggerSelector: "[data-bento-card]",
    start: "top 82%",
  });

  const { isInTray, toggleTray, trayIcons, openInspector } = useTray();
  const { showToast } = useToast();

  const anatomyChoices = icons.slice(0, 4);
  const [selectedAnatomy, setSelectedAnatomy] = useState<IconItem>(
    anatomyChoices[0] ?? icons[0],
  );
  const [checkerMode, setCheckerMode] = useState(false);

  const contextChoices = icons.slice(0, 4);
  const [contextIcon, setContextIcon] = useState<IconItem>(contextChoices[1] ?? icons[0]);

  const [exportTab, setExportTab] = useState<ExportTab>("attribution");

  const snippets: Record<ExportTab, string> = {
    attribution: getAttributionHtml(),
    text: getAttributionText(),
    react: `<Image\n  src="${selectedAnatomy.png}"\n  alt="${getIconAltText(selectedAnatomy.name)}"\n  width={160}\n  height={160}\n/>`,
    html: `<img src="${selectedAnatomy.png}" alt="${getIconAltText(selectedAnatomy.name)}" width="160" height="160" />`,
  };

  return (
    <section
      ref={sectionRef}
      id="bento-showcase"
      data-cursor-theme="blue"
      aria-labelledby="bento-heading"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 font-mono text-[11px] font-medium text-neutral-700 dark:border-white/12 dark:bg-[#161616] dark:text-neutral-300">
          <Sparkles className="h-3 w-3 text-violet-500" aria-hidden="true" />
          CURATED DESIGN ECOSYSTEM
        </span>
        <h2
          id="bento-heading"
          className="mt-4 text-3xl font-extrabold tracking-tight text-[#121212] sm:text-4xl dark:text-white"
        >
          Built like a 3D studio, shipped like a design platform
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
          Inspect curated {SITE_NAME} assets in real UI contexts, batch-bundle PNGs into a
          ZIP, and grab your attribution snippet in one click.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Card 1: 2000x2000 Clay Anatomy */}
        <div
          data-bento-card
          className="glass-panel rounded-3xl border border-neutral-200/90 p-6 shadow-xs lg:col-span-7 dark:border-white/10"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#121212] dark:text-white">
                2000×2000 Clay Anatomy
              </h3>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                500×500 WebP grid previews paired with 2000×2000 transparent PNG exports.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCheckerMode((prev) => !prev)}
              className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-1.5 font-mono text-[11px] font-semibold text-neutral-700 transition hover:border-neutral-300 dark:border-white/12 dark:bg-white/5 dark:text-neutral-300"
            >
              {checkerMode ? "Alpha Grid: ON" : "Studio Glow"}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div
              className={`relative flex h-48 items-center justify-center rounded-2xl border border-dashed border-neutral-300 sm:col-span-6 dark:border-white/15 ${
                checkerMode
                  ? "bg-checkerboard"
                  : "bg-dot-matrix bg-[radial-gradient(circle_at_50%_40%,rgba(139,92,246,0.18),transparent_75%)]"
              }`}
            >
              <Image
                src={selectedAnatomy.preview}
                alt={getIconAltText(selectedAnatomy.name)}
                width={500}
                height={500}
                className="h-32 w-32 object-contain drop-shadow-lg"
              />
              <span className="absolute right-2.5 bottom-2 font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                2000×2000 · alpha
              </span>
            </div>

            <div className="flex flex-col justify-between gap-3 sm:col-span-6">
              <div className="grid grid-cols-2 gap-2">
                {anatomyChoices.map((item) => {
                  const active = item.slug === selectedAnatomy.slug;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => setSelectedAnatomy(item)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        active
                          ? "border-violet-500/70 bg-violet-500/10 text-[#121212] dark:text-white"
                          : "border-neutral-200 bg-neutral-50 text-neutral-600 hover:text-[#121212] dark:border-white/10 dark:bg-[#191919] dark:text-neutral-400 dark:hover:text-white"
                      }`}
                    >
                      <Image
                        src={item.preview}
                        alt=""
                        width={20}
                        height={20}
                        className="h-5 w-5 object-contain"
                      />
                      <span className="truncate">{item.name}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => openInspector(selectedAnatomy)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#121212] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-[#121212] dark:hover:bg-neutral-200"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Inspect {selectedAnatomy.name}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: In-UI Context Check */}
        <div
          data-bento-card
          className="glass-panel rounded-3xl border border-neutral-200/90 p-6 shadow-xs lg:col-span-5 dark:border-white/10"
        >
          <h3 className="text-base font-bold text-[#121212] dark:text-white">
            In-UI Context Check
          </h3>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Verify scale &amp; contrast inside real product cards before downloading.
          </p>

          <div className="mt-4 space-y-2.5 rounded-2xl border border-neutral-200/80 bg-neutral-50 p-3.5 dark:border-white/10 dark:bg-[#0D0D0D]">
            <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-[#161616]">
              <div className="flex items-center gap-2.5">
                <Image
                  src={contextIcon.preview}
                  alt=""
                  width={36}
                  height={36}
                  className="h-9 w-9 object-contain"
                />
                <div>
                  <p className="text-xs font-bold text-[#121212] dark:text-white">
                    {contextIcon.name} Highlight
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Hero &amp; Bento Card
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                3D PNG
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#161616]">
              <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                Swap icon:
              </span>
              <div className="flex items-center gap-1.5">
                {contextChoices.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => setContextIcon(item)}
                    aria-label={`Preview ${item.name} in UI context`}
                    className={`rounded-lg border p-1 transition ${
                      contextIcon.slug === item.slug
                        ? "border-violet-500 bg-violet-500/15"
                        : "border-neutral-200 hover:border-neutral-300 dark:border-white/10"
                    }`}
                  >
                    <Image
                      src={item.preview}
                      alt=""
                      width={20}
                      height={20}
                      className="h-5 w-5 object-contain"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Batch Tray & ZIP */}
        <div
          data-bento-card
          className="glass-panel rounded-3xl border border-neutral-200/90 p-6 shadow-xs lg:col-span-5 dark:border-white/10"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#121212] dark:text-white">
                Batch Tray &amp; ZIP
              </h3>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Click icons below to queue a custom multi-icon ZIP export.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-neutral-700 dark:border-white/12 dark:bg-white/5 dark:text-neutral-200">
              <Layers className="h-3 w-3 text-violet-500" aria-hidden="true" />
              {trayIcons.length} in tray
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {icons.slice(0, 6).map((icon) => {
              const selected = isInTray(icon.slug);
              return (
                <button
                  key={icon.slug}
                  type="button"
                  onClick={() => {
                    toggleTray(icon.slug);
                    showToast(
                      selected
                        ? `Removed ${icon.name} from tray`
                        : `Added ${icon.name} to tray`,
                      "info",
                    );
                  }}
                  aria-pressed={selected}
                  aria-label={`Toggle ${icon.name} in batch tray`}
                  className={`relative flex aspect-square items-center justify-center rounded-xl border p-2 transition ${
                    selected
                      ? "border-violet-500 bg-violet-500/15"
                      : "border-neutral-200 bg-neutral-50 hover:border-neutral-300 dark:border-white/10 dark:bg-[#1A1A1A]"
                  }`}
                >
                  <Image
                    src={icon.preview}
                    alt=""
                    width={48}
                    height={48}
                    className="h-full w-full object-contain"
                  />
                  {selected && (
                    <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-violet-600 text-white">
                      <Check className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5">
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              Includes ATTRIBUTION-AND-LICENSE.txt
            </span>
            <span className="font-mono">client-side JSZip</span>
          </div>
        </div>

        {/* Card 4: Drop-in Exports & Attribution */}
        <div
          data-bento-card
          className="glass-panel rounded-3xl border border-neutral-200/90 p-6 shadow-xs lg:col-span-7 dark:border-white/10"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#121212] dark:text-white">
                Drop-in Code &amp; Attribution
              </h3>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Free for commercial projects with a visible link back to {SITE_NAME}.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-neutral-200 bg-neutral-100 p-0.5 dark:border-white/10 dark:bg-[#0D0D0D]">
              {(
                [
                  { id: "attribution", label: "HTML Credit" },
                  { id: "text", label: "Plain Text" },
                  { id: "react", label: "Next.js" },
                  { id: "html", label: "<img>" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setExportTab(tab.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    exportTab === tab.id
                      ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                      : "text-neutral-600 dark:text-neutral-400"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-[#0D0D0D]">
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-neutral-800 dark:text-neutral-200">
              <code>{snippets[exportTab]}</code>
            </pre>
            <CopyButton
              text={snippets[exportTab]}
              label="Copy"
              className="shrink-0 self-start sm:self-center"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
