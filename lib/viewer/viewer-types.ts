export type ModelFormat = "glb" | "gltf" | "obj" | "stl" | "fbx" | "usdz";

export const PREVIEWABLE_MODEL_FORMATS: readonly ModelFormat[] = [
  "glb",
  "gltf",
  "obj",
  "stl",
  "fbx",
];

export const DOWNLOAD_COMPATIBLE_3D_FORMATS: readonly ModelFormat[] = [
  "glb",
  "gltf",
  "obj",
  "stl",
  "fbx",
  "usdz",
];

export type LightingPresetId = "studio" | "soft" | "bright" | "dark";

export interface LightingPresetConfig {
  id: LightingPresetId;
  label: string;
  ambientIntensity: number;
  directionalIntensity: number;
  fillIntensity: number;
  exposure: number;
  recommendedBackground: string;
}

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPresetConfig> = {
  studio: {
    id: "studio",
    label: "Studio",
    ambientIntensity: 0.75,
    directionalIntensity: 1.6,
    fillIntensity: 0.65,
    exposure: 1.05,
    recommendedBackground: "#111115",
  },
  soft: {
    id: "soft",
    label: "Soft",
    ambientIntensity: 1.15,
    directionalIntensity: 0.95,
    fillIntensity: 0.85,
    exposure: 1.0,
    recommendedBackground: "#1A1926",
  },
  bright: {
    id: "bright",
    label: "Bright",
    ambientIntensity: 1.35,
    directionalIntensity: 2.1,
    fillIntensity: 1.0,
    exposure: 1.25,
    recommendedBackground: "#F4F4F6",
  },
  dark: {
    id: "dark",
    label: "Dark",
    ambientIntensity: 0.35,
    directionalIntensity: 1.35,
    fillIntensity: 0.35,
    exposure: 0.9,
    recommendedBackground: "#09090B",
  },
};

export interface ViewerConfig {
  autoRotate: boolean;
  showGrid: boolean;
  showAxes: boolean;
  wireframe: boolean;
  backgroundColor: string;
  lightingPreset: LightingPresetId;
  ambientIntensity: number;
  directionalIntensity: number;
  exposure: number;
  roughnessOverride: number | null;
  metalnessOverride: number | null;
}

export const DEFAULT_VIEWER_CONFIG: ViewerConfig = {
  autoRotate: true,
  showGrid: true,
  showAxes: false,
  wireframe: false,
  backgroundColor: "transparent",
  lightingPreset: "studio",
  ambientIntensity: LIGHTING_PRESETS.studio.ambientIntensity,
  directionalIntensity: LIGHTING_PRESETS.studio.directionalIntensity,
  exposure: LIGHTING_PRESETS.studio.exposure,
  roughnessOverride: null,
  metalnessOverride: null,
};

export interface AnimationClipSummary {
  name: string;
  duration: number;
}

export interface AnimationControlState {
  clips: AnimationClipSummary[];
  selectedClip: string | null;
  isPlaying: boolean;
  loop: boolean;
  playbackSpeed: number;
}

export interface ExtractedModelMetadata {
  format: ModelFormat;
  fileSizeBytes?: number;
  triangleCount: number;
  vertexCount: number;
  materialCount: number;
  meshCount: number;
  animationCount: number;
  animationNames: string[];
  boundingBox: {
    width: number;
    height: number;
    depth: number;
  };
}

export interface ModelAssetInfo {
  name: string;
  slug: string;
  format: ModelFormat;
  fileSizeBytes?: number;
  sourceRepo?: string;
  author?: string;
  license?: string;
  attributionRequired?: boolean;
  attributionText?: string;
  downloadUrl?: string;
  originalUrl?: string;
}
