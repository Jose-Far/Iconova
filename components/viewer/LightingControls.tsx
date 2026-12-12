"use client";

import { RotateCcw, Sun } from "lucide-react";
import {
  LIGHTING_PRESETS,
  type LightingPresetId,
  type ViewerConfig,
} from "@/lib/viewer/viewer-types";

interface LightingControlsProps {
  config: ViewerConfig;
  onChange: (patch: Partial<ViewerConfig>) => void;
}

const PRESET_ORDER: LightingPresetId[] = ["studio", "soft", "bright", "dark"];

export function LightingControls({ config, onChange }: LightingControlsProps) {
  const applyPreset = (presetId: LightingPresetId) => {
    const preset = LIGHTING_PRESETS[presetId];
    onChange({
      lightingPreset: presetId,
      ambientIntensity: preset.ambientIntensity,
      directionalIntensity: preset.directionalIntensity,
      exposure: preset.exposure,
    });
  };

  const resetMaterials = () => {
    onChange({
      roughnessOverride: null,
      metalnessOverride: null,
      wireframe: false,
    });
  };

  return (
    <div className="space-y-3.5 rounded-2xl border border-neutral-200/90 bg-white/90 p-3.5 dark:border-white/10 dark:bg-[#141414]/90">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          <Sun className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
          Lighting &amp; Surface
        </span>
        {(config.roughnessOverride !== null || config.metalnessOverride !== null) && (
          <button
            type="button"
            onClick={resetMaterials}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-600 hover:text-violet-500 dark:text-violet-400"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Original Material</span>
          </button>
        )}
      </div>

      <div
        className="grid grid-cols-4 gap-1.5"
        role="group"
        aria-label="Lighting presets"
      >
        {PRESET_ORDER.map((id) => {
          const preset = LIGHTING_PRESETS[id];
          const active = config.lightingPreset === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => applyPreset(id)}
              aria-pressed={active}
              className={`rounded-xl border px-2 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                active
                  ? "border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300"
                  : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-300"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-2.5">
        <SliderRow
          id="ambient-intensity"
          label="Ambient Light"
          value={config.ambientIntensity}
          min={0}
          max={2.5}
          step={0.05}
          displayValue={config.ambientIntensity.toFixed(2)}
          onChange={(v) => onChange({ ambientIntensity: v })}
        />
        <SliderRow
          id="directional-intensity"
          label="Key Light"
          value={config.directionalIntensity}
          min={0}
          max={3.5}
          step={0.05}
          displayValue={config.directionalIntensity.toFixed(2)}
          onChange={(v) => onChange({ directionalIntensity: v })}
        />
        <SliderRow
          id="viewer-exposure"
          label="Exposure"
          value={config.exposure}
          min={0.5}
          max={2.0}
          step={0.05}
          displayValue={config.exposure.toFixed(2)}
          onChange={(v) => onChange({ exposure: v })}
        />
        <SliderRow
          id="material-roughness"
          label="Roughness Override"
          value={config.roughnessOverride ?? 0.5}
          min={0}
          max={1}
          step={0.05}
          displayValue={
            config.roughnessOverride === null
              ? "Auto"
              : config.roughnessOverride.toFixed(2)
          }
          onChange={(v) => onChange({ roughnessOverride: v })}
        />
        <SliderRow
          id="material-metalness"
          label="Metalness Override"
          value={config.metalnessOverride ?? 0.1}
          min={0}
          max={1}
          step={0.05}
          displayValue={
            config.metalnessOverride === null
              ? "Auto"
              : config.metalnessOverride.toFixed(2)
          }
          onChange={(v) => onChange({ metalnessOverride: v })}
        />
      </div>
    </div>
  );
}

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (value: number) => void;
}

function SliderRow({
  id,
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}: SliderRowProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <label
          htmlFor={id}
          className="font-medium text-neutral-700 dark:text-neutral-300"
        >
          {label}
        </label>
        <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
          {displayValue}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer accent-violet-600"
      />
    </div>
  );
}
