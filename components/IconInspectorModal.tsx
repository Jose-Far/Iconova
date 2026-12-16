"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Bell, Check, Plus, RotateCcw, Sparkles, X } from "lucide-react";
import { getIconAttributionSnippets } from "@/lib/attribution";
import { getIconAltText } from "@/lib/sources";
import { getCategoryMetadata, SITE_NAME, SITE_URL } from "@/lib/site";
import { AttributionBox } from "./AttributionBox";
import { CopyButton } from "./CopyButton";
import { DownloadButton } from "./DownloadButton";
import { FigmaIcon } from "./FigmaIcon";
import { useToast } from "./Toast";
import { useTray } from "./TrayProvider";

type BackdropMode = "glow" | "dark" | "light" | "transparent";
type OutputTab = "attribution" | "react" | "html" | "preview";

export function IconInspectorModal() {
  const { inspectedIcon, closeInspector, isInTray, toggleTray } = useTray();
  const { showToast } = useToast();

  const [previewSize, setPreviewSize] = useState(168);
  const [backdrop, setBackdrop] = useState<BackdropMode>("glow");
  const [activeTab, setActiveTab] = useState<OutputTab>("attribution");
  const [uiSurface, setUiSurface] = useState<"dark" | "light">("dark");

  useEffect(() => {
    if (!inspectedIcon) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeInspector();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeInspector, inspectedIcon]);

  if (!inspectedIcon) {
    return null;
  }

  const inTray = isInTray(inspectedIcon.slug);
  const categoryName = getCategoryMetadata(inspectedIcon.category).name;
  const attributionSnippets = getIconAttributionSnippets(
    inspectedIcon,
    `/icons/${inspectedIcon.slug}`,
  );

  const reactSnippet = `import Image from "next/image";

export function ${inspectedIcon.name.replace(/[^a-zA-Z0-9]/g, "")}Icon() {
  return (
    <>
      <Image
        src="${inspectedIcon.png}"
        alt="${getIconAltText(inspectedIcon.name, inspectedIcon.style)}"
        width={128}
        height={128}
      />
      {/* Credit: ${attributionSnippets.text} */}
    </>
  );
}`;

  const htmlSnippet = `<img
  src="${SITE_URL}${inspectedIcon.png}"
  alt="${getIconAltText(inspectedIcon.name, inspectedIcon.style)}"
  width="128"
  height="128"
/>
${attributionSnippets.html}`;

  const stageBgClass: Record<BackdropMode, string> = {
    glow: "bg-dot-matrix bg-[radial-gradient(circle_at_50%_40%,rgba(139,92,246,0.22),rgba(59,130,246,0.08)_55%,transparent_85%)] bg-neutral-100 dark:bg-[#111111]",
    dark: "bg-dot-matrix bg-[#0B0B0C]",
    light: "bg-dot-matrix bg-white",
    transparent: "bg-checkerboard bg-neutral-100 dark:bg-neutral-900",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspector-modal-title"
      onClick={closeInspector}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-neutral-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#141414]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200/80 px-5 py-4 sm:px-6 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="inspector-modal-title"
              className="text-lg font-bold text-[#121212] dark:text-white"
            >
              {inspectedIcon.name}
            </h2>
            <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-neutral-700 dark:border-white/12 dark:bg-white/10 dark:text-neutral-300">
              {categoryName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/icons/${inspectedIcon.slug}`}
              onClick={closeInspector}
              className="inline-flex items-center gap-1 rounded-xl border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:text-[#121212] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/12 dark:text-neutral-300 dark:hover:text-white"
            >
              <span>Full Page</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={closeInspector}
              aria-label="Close icon inspector"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 transition hover:bg-neutral-100 hover:text-[#121212] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/12 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Split Body */}
        <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
          {/* Left Pane: Preview & Controls */}
          <div className="space-y-4 lg:col-span-5">
            <div
              className={`relative flex h-60 items-center justify-center overflow-hidden rounded-2xl border border-neutral-200 dark:border-white/10 ${stageBgClass[backdrop]}`}
            >
              <Image
                src={inspectedIcon.preview}
                alt={getIconAltText(inspectedIcon.name)}
                width={500}
                height={500}
                style={{ width: previewSize, height: previewSize }}
                className="object-contain transition-all duration-150 drop-shadow-xl"
              />
              <span className="absolute right-3 bottom-2.5 rounded-lg border border-neutral-200/80 bg-white/85 px-2 py-0.5 font-mono text-[10px] text-neutral-600 backdrop-blur-xs dark:border-white/12 dark:bg-black/60 dark:text-neutral-300">
                2000×2000px · PNG
              </span>
            </div>

            <div className="space-y-3 rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-4 dark:border-white/10 dark:bg-[#191919]">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="inspector-size-slider"
                  className="font-semibold text-neutral-700 dark:text-neutral-200"
                >
                  Preview Size
                </label>
                <span className="font-mono text-neutral-500 dark:text-neutral-400">
                  {previewSize}px
                </span>
              </div>
              <input
                id="inspector-size-slider"
                type="range"
                min={64}
                max={210}
                step={4}
                value={previewSize}
                onChange={(e) => setPreviewSize(Number(e.target.value))}
                className="w-full accent-violet-600"
              />

              <div className="pt-1">
                <p className="mb-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                  Stage Backdrop
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(["glow", "dark", "light", "transparent"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setBackdrop(mode)}
                      className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold capitalize transition ${
                        backdrop === mode
                          ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                          : "border border-neutral-200 bg-white text-neutral-600 hover:text-[#121212] dark:border-white/10 dark:bg-[#141414] dark:text-neutral-400 dark:hover:text-white"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <DownloadButton
                pngUrl={inspectedIcon.png}
                slug={inspectedIcon.slug}
                name={inspectedIcon.name}
              />

              <button
                type="button"
                onClick={() => {
                  toggleTray(inspectedIcon.slug);
                  showToast(
                    inTray
                      ? `Removed ${inspectedIcon.name} from tray`
                      : `Added ${inspectedIcon.name} to batch tray`,
                    "info",
                  );
                }}
                className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-3.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                  inTray
                    ? "border border-violet-500/50 bg-violet-500/15 text-violet-700 dark:text-violet-300"
                    : "border border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-200"
                }`}
              >
                {inTray ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{inTray ? "In tray" : "Add to tray"}</span>
              </button>

              {inspectedIcon.figmaUrl && (
                <a
                  href={inspectedIcon.figmaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open in Figma"
                  title="Open in Figma"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-neutral-200 bg-white text-neutral-800 transition hover:border-neutral-300 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-200"
                >
                  <FigmaIcon className="h-4 w-4" />
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setPreviewSize(168);
                  setBackdrop("glow");
                }}
                aria-label="Reset preview controls"
                title="Reset controls"
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-neutral-200 bg-white text-neutral-600 transition hover:border-neutral-300 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-300"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right Pane: Tabs & Code/UI Preview */}
          <div className="flex flex-col lg:col-span-7">
            <div
              role="tablist"
              aria-label="Inspector output format"
              className="inline-flex w-fit flex-wrap gap-1 rounded-2xl border border-neutral-200 bg-neutral-100 p-1 dark:border-white/10 dark:bg-[#0D0D0D]"
            >
              {(
                [
                  { id: "attribution", label: "Attribution" },
                  { id: "react", label: "React / Next" },
                  { id: "html", label: "HTML <img>" },
                  { id: "preview", label: "UI Preview" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? "bg-[#121212] text-white shadow-xs dark:bg-white dark:text-[#121212]"
                      : "text-neutral-600 hover:text-[#121212] dark:text-neutral-400 dark:hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-4 flex-1 space-y-4">
              {activeTab === "attribution" && (
                <>
                  <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                    {inspectedIcon.description}
                  </p>
                  <AttributionBox
                    subject={inspectedIcon}
                    pagePath={`/icons/${inspectedIcon.slug}`}
                  />
                </>
              )}

              {activeTab === "react" && (
                <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-white/10 dark:bg-[#0D0D0D]">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                      Next.js Image Component + Credit
                    </span>
                    <CopyButton
                      text={reactSnippet}
                      label="Copy TSX"
                      toastMessage="Copied React component snippet"
                    />
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-neutral-800 dark:text-neutral-200">
                    <code>{reactSnippet}</code>
                  </pre>
                </div>
              )}

              {activeTab === "html" && (
                <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-white/10 dark:bg-[#0D0D0D]">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                      HTML Image + Attribution Link
                    </span>
                    <CopyButton
                      text={htmlSnippet}
                      label="Copy HTML"
                      toastMessage="Copied HTML img + attribution"
                    />
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-neutral-800 dark:text-neutral-200">
                    <code>{htmlSnippet}</code>
                  </pre>
                </div>
              )}

              {activeTab === "preview" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                      In-UI Context Preview
                    </span>
                    <div className="inline-flex rounded-xl border border-neutral-200 p-0.5 text-xs dark:border-white/12">
                      <button
                        type="button"
                        onClick={() => setUiSurface("light")}
                        className={`rounded-lg px-2.5 py-1 font-medium ${
                          uiSurface === "light"
                            ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                            : "text-neutral-500"
                        }`}
                      >
                        Light
                      </button>
                      <button
                        type="button"
                        onClick={() => setUiSurface("dark")}
                        className={`rounded-lg px-2.5 py-1 font-medium ${
                          uiSurface === "dark"
                            ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                            : "text-neutral-500"
                        }`}
                      >
                        Dark
                      </button>
                    </div>
                  </div>

                  <div
                    className={`space-y-3 rounded-2xl border p-4 transition ${
                      uiSurface === "dark"
                        ? "border-white/12 bg-[#0D0D0D] text-white"
                        : "border-neutral-200 bg-neutral-50 text-[#121212]"
                    }`}
                  >
                    <div className="flex items-center justify-between rounded-xl border border-current/10 px-3.5 py-2.5">
                      <div className="flex items-center gap-3">
                        <Image
                          src={inspectedIcon.preview}
                          alt=""
                          width={40}
                          height={40}
                          className="h-10 w-10 object-contain"
                        />
                        <div>
                          <p className="text-xs font-bold">
                            {inspectedIcon.name} Feature Card
                          </p>
                          <p className="text-[11px] opacity-65">
                            Ready for hero &amp; feature grids
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-2.5 py-1 text-[10px] font-semibold text-white">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        New
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-current/10 px-3.5 py-2.5">
                      <div className="flex items-center gap-2.5 text-xs">
                        <Bell className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                        <span>{SITE_NAME} asset synced cleanly</span>
                      </div>
                      <Image
                        src={inspectedIcon.preview}
                        alt=""
                        width={24}
                        height={24}
                        className="h-6 w-6 object-contain"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                      Optical Size Scale
                    </p>
                    <div className="flex items-end gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-white/10 dark:bg-[#0D0D0D]">
                      {[24, 32, 48, 64].map((size) => (
                        <div key={size} className="flex flex-col items-center gap-1.5">
                          <Image
                            src={inspectedIcon.preview}
                            alt=""
                            width={size}
                            height={size}
                            style={{ width: size, height: size }}
                            className="object-contain"
                          />
                          <span className="font-mono text-[10px] text-neutral-500">
                            {size}px
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab !== "attribution" && (
                <AttributionBox compact title="Attribution Credit" />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
