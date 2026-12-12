"use client";

import { Film, Pause, Play, Repeat, RotateCcw } from "lucide-react";
import type { AnimationControlState } from "@/lib/viewer/viewer-types";

interface AnimationControlsProps {
  state: AnimationControlState;
  onChange: (patch: Partial<AnimationControlState>) => void;
  onResetAnimation: () => void;
}

export function AnimationControls({
  state,
  onChange,
  onResetAnimation,
}: AnimationControlsProps) {
  const hasClips = state.clips.length > 0;

  return (
    <div className="space-y-3 rounded-2xl border border-neutral-200/90 bg-white/90 p-3.5 dark:border-white/10 dark:bg-[#141414]/90">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          <Film className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
          Animations ({state.clips.length})
        </span>
        {hasClips && (
          <button
            type="button"
            onClick={onResetAnimation}
            aria-label="Reset animation playback"
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 text-[11px] font-medium text-neutral-700 transition hover:border-violet-400/60 hover:text-violet-700 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-300"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {!hasClips ? (
        <p className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50/70 px-3 py-2.5 text-xs text-neutral-500 dark:border-white/10 dark:bg-neutral-900/50 dark:text-neutral-400">
          Static 3D model — no embedded animation clips found in this asset.
        </p>
      ) : (
        <div className="space-y-2.5">
          <div>
            <label htmlFor="animation-clip-select" className="sr-only">
              Select animation clip
            </label>
            <select
              id="animation-clip-select"
              value={state.selectedClip ?? state.clips[0]?.name ?? ""}
              onChange={(e) => onChange({ selectedClip: e.target.value })}
              className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-800 focus:border-violet-500 focus:outline-none dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-100"
            >
              {state.clips.map((clip) => (
                <option key={clip.name} value={clip.name}>
                  {clip.name} ({clip.duration.toFixed(2)}s)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange({ isPlaying: !state.isPlaying })}
              aria-label={state.isPlaying ? "Pause animation" : "Play animation"}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:from-violet-500 hover:to-blue-500"
            >
              {state.isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onChange({ loop: !state.loop })}
              aria-pressed={state.loop}
              aria-label="Toggle animation loop"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                state.loop
                  ? "border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300"
                  : "border-neutral-200 bg-white text-neutral-700 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-300"
              }`}
            >
              <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Loop</span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="animation-speed-range"
                className="font-medium text-neutral-700 dark:text-neutral-300"
              >
                Playback Speed
              </label>
              <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                {state.playbackSpeed.toFixed(2)}x
              </span>
            </div>
            <input
              id="animation-speed-range"
              type="range"
              min={0.25}
              max={2.5}
              step={0.25}
              value={state.playbackSpeed}
              onChange={(e) => onChange({ playbackSpeed: Number(e.target.value) })}
              className="h-1.5 w-full cursor-pointer accent-violet-600"
            />
          </div>
        </div>
      )}
    </div>
  );
}
