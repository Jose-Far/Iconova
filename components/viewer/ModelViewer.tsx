"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Box,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
} from "lucide-react";
import { isPreviewableFormat } from "@/lib/viewer/model-loader";
import {
  DEFAULT_VIEWER_CONFIG,
  type AnimationClipSummary,
  type AnimationControlState,
  type ExtractedModelMetadata,
  type ModelAssetInfo,
  type ViewerConfig,
} from "@/lib/viewer/viewer-types";
import { AnimationControls } from "./AnimationControls";
import { LightingControls } from "./LightingControls";
import { ModelInformation } from "./ModelInformation";
import { ViewerControls } from "./ViewerControls";

const ViewerCanvas = dynamic(() => import("./ViewerCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
      <Loader2 className="h-6 w-6 animate-spin text-violet-500" aria-hidden="true" />
      <span>Initializing ICONOVA 3D Studio...</span>
    </div>
  ),
});

interface ModelViewerProps {
  modelUrl: string;
  asset: ModelAssetInfo;
  className?: string;
}

export function ModelViewer({ modelUrl, asset, className }: ModelViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [config, setConfig] = useState<ViewerConfig>(DEFAULT_VIEWER_CONFIG);
  const [metadata, setMetadata] = useState<ExtractedModelMetadata | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    isPreviewableFormat(asset.format) ? "loading" : "error",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(
    isPreviewableFormat(asset.format)
      ? null
      : `Format "${asset.format.toUpperCase()}" is download-compatible only. Live 3D preview supports GLB, GLTF, OBJ, STL, and FBX.`,
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetCameraNonce, setResetCameraNonce] = useState(0);
  const [resetAnimationNonce, setResetAnimationNonce] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [activeTab, setActiveTab] = useState<
    "controls" | "lighting" | "animation" | "info"
  >("controls");

  const [animationState, setAnimationState] = useState<AnimationControlState>({
    clips: [],
    selectedClip: null,
    isPlaying: true,
    loop: true,
    playbackSpeed: 1,
  });

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  const handleLoadStart = useCallback(() => {
    setStatus("loading");
    setErrorMessage(null);
  }, []);

  const handleLoaded = useCallback(
    (nextMeta: ExtractedModelMetadata, clips: AnimationClipSummary[]) => {
      setMetadata(nextMeta);
      setAnimationState({
        clips,
        selectedClip: clips[0]?.name ?? null,
        isPlaying: clips.length > 0,
        loop: true,
        playbackSpeed: 1,
      });
      setStatus("ready");
      setErrorMessage(null);
    },
    [],
  );

  const handleError = useCallback((message: string) => {
    setStatus("error");
    setErrorMessage(message);
  }, []);

  const patchConfig = useCallback((patch: Partial<ViewerConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const patchAnimation = useCallback((patch: Partial<AnimationControlState>) => {
    setAnimationState((prev) => ({ ...prev, ...patch }));
  }, []);

  const previewable = isPreviewableFormat(asset.format);
  const canvasUrl =
    reloadNonce > 0
      ? `${modelUrl}${modelUrl.includes("?") ? "&" : "?"}reload=${reloadNonce}`
      : modelUrl;

  return (
    <div
      ref={containerRef}
      data-cursor-theme="cyan"
      className={`flex flex-col gap-4 ${
        isFullscreen ? "bg-neutral-950 p-4" : ""
      } ${className ?? ""}`}
    >
      <div
        data-cursor="viewer"
        className="relative flex h-[400px] w-full items-center justify-center overflow-hidden rounded-3xl border border-neutral-200/90 bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.18),rgba(59,130,246,0.06)_58%,transparent_85%)] bg-neutral-100/80 shadow-[0_24px_60px_-20px_rgba(124,58,237,0.22)] sm:h-[480px] dark:border-white/12 dark:bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.26),rgba(59,130,246,0.09)_58%,rgba(10,10,16,0.92)_92%)] dark:bg-[#0B0B12] dark:shadow-[0_28px_70px_-20px_rgba(0,0,0,0.85)]"
      >
        {previewable && status !== "error" ? (
          <>
            <ViewerCanvas
              modelUrl={canvasUrl}
              format={asset.format}
              config={config}
              animationState={animationState}
              resetCameraNonce={resetCameraNonce}
              resetAnimationNonce={resetAnimationNonce}
              onLoadStart={handleLoadStart}
              onLoaded={handleLoaded}
              onError={handleError}
            />

            {status === "loading" && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-neutral-950/30 backdrop-blur-[2px]"
              >
                <Loader2
                  className="h-7 w-7 animate-spin text-violet-400"
                  aria-hidden="true"
                />
                <span className="rounded-full bg-neutral-900/85 px-3 py-1 text-xs font-medium text-neutral-100">
                  Loading {asset.format.toUpperCase()} geometry...
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="absolute top-3 right-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-neutral-950/70 text-neutral-100 backdrop-blur-md transition hover:border-violet-400/60 hover:bg-neutral-900"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-neutral-950/75 px-3 py-1 text-[11px] font-medium text-neutral-100 backdrop-blur-md">
                <Box className="h-3 w-3 text-cyan-400" aria-hidden="true" />
                Drag to orbit · Scroll to zoom · Right-drag to pan
              </span>
            </div>
          </>
        ) : (
          <div className="flex max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-500">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
              {previewable ? "Unable to render 3D preview" : "Download-ready 3D asset"}
            </h3>
            <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              {errorMessage ?? "This 3D model could not be displayed."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {previewable && (
                <button
                  type="button"
                  onClick={() => {
                    setStatus("loading");
                    setErrorMessage(null);
                    setReloadNonce((n) => n + 1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:border-violet-400 dark:border-white/15 dark:bg-neutral-900 dark:text-neutral-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry Preview</span>
                </button>
              )}
              <a
                href={asset.downloadUrl ?? modelUrl}
                download={`${asset.slug}.${asset.format}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download {asset.format.toUpperCase()}</span>
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Compact studio tab selector */}
      <div
        role="tablist"
        aria-label="3D viewer studio panels"
        className="glass-panel grid grid-cols-4 gap-1 rounded-2xl border border-neutral-200/90 p-1 shadow-xs dark:border-white/10"
      >
        {(
          [
            { id: "controls", label: "Viewport" },
            { id: "lighting", label: "Lighting" },
            {
              id: "animation",
              label:
                animationState.clips.length > 0
                  ? `Motion (${animationState.clips.length})`
                  : "Motion",
            },
            { id: "info", label: "Model Info" },
          ] as const
        ).map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-2 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                selected
                  ? "bg-white text-neutral-950 shadow-xs dark:bg-neutral-800 dark:text-white"
                  : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "controls" && (
        <ViewerControls
          config={config}
          isFullscreen={isFullscreen}
          onChange={patchConfig}
          onResetCamera={() => setResetCameraNonce((n) => n + 1)}
          onToggleFullscreen={handleToggleFullscreen}
        />
      )}

      {activeTab === "lighting" && (
        <LightingControls config={config} onChange={patchConfig} />
      )}

      {activeTab === "animation" && (
        <AnimationControls
          state={animationState}
          onChange={patchAnimation}
          onResetAnimation={() => setResetAnimationNonce((n) => n + 1)}
        />
      )}

      {activeTab === "info" && <ModelInformation asset={asset} metadata={metadata} />}
    </div>
  );
}
