import * as THREE from "three";
import { centerAndNormalizeModel } from "@/lib/viewer/model-metadata";
import { PREVIEWABLE_MODEL_FORMATS, type ModelFormat } from "@/lib/viewer/viewer-types";

export const MAX_MODEL_FILE_BYTES = 50 * 1024 * 1024; // 50 MB limit

export type ModelLoaderErrorCode =
  "UNSUPPORTED_FORMAT" | "FILE_TOO_LARGE" | "NETWORK_ERROR" | "PARSE_ERROR";

export class ModelLoaderError extends Error {
  public readonly code: ModelLoaderErrorCode;

  constructor(code: ModelLoaderErrorCode, message: string) {
    super(message);
    this.name = "ModelLoaderError";
    this.code = code;
  }
}

export interface LoadedModelResult {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  format: ModelFormat;
  fileSizeBytes: number;
}

export function detectModelFormat(urlOrPath: string): ModelFormat | null {
  const clean = urlOrPath.split("?")[0].split("#")[0].trim().toLowerCase();
  const match = clean.match(/\.([a-z0-9]+)$/);
  if (!match) return null;
  const ext = match[1];
  if (
    ext === "glb" ||
    ext === "gltf" ||
    ext === "obj" ||
    ext === "stl" ||
    ext === "fbx" ||
    ext === "usdz"
  ) {
    return ext;
  }
  return null;
}

export function isPreviewableFormat(format: ModelFormat | null): boolean {
  if (!format) return false;
  return PREVIEWABLE_MODEL_FORMATS.includes(format);
}

export async function parseModelBuffer(
  buffer: ArrayBuffer,
  format: ModelFormat,
  resourcePath = "/",
): Promise<LoadedModelResult> {
  if (buffer.byteLength === 0) {
    throw new ModelLoaderError("PARSE_ERROR", "3D model file is empty.");
  }
  if (buffer.byteLength > MAX_MODEL_FILE_BYTES) {
    throw new ModelLoaderError(
      "FILE_TOO_LARGE",
      `Model exceeds maximum preview limit of ${Math.round(MAX_MODEL_FILE_BYTES / (1024 * 1024))} MB.`,
    );
  }
  if (!isPreviewableFormat(format)) {
    throw new ModelLoaderError(
      "UNSUPPORTED_FORMAT",
      `Format "${format.toUpperCase()}" is available for download only; live WebGL preview supports GLB, GLTF, OBJ, STL, and FBX.`,
    );
  }

  let rootGroup = new THREE.Group();
  let animations: THREE.AnimationClip[] = [];

  try {
    if (format === "glb" || format === "gltf") {
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const loader = new GLTFLoader();
      const gltf = await new Promise<{
        scene: THREE.Group;
        animations: THREE.AnimationClip[];
      }>((resolve, reject) => {
        loader.parse(buffer, resourcePath, resolve, reject);
      });
      rootGroup = gltf.scene ?? new THREE.Group();
      animations = gltf.animations ?? [];
    } else if (format === "obj") {
      const { OBJLoader } = await import("three/examples/jsm/loaders/OBJLoader.js");
      const loader = new OBJLoader();
      const text = new TextDecoder().decode(buffer);
      rootGroup = loader.parse(text);
    } else if (format === "stl") {
      const { STLLoader } = await import("three/examples/jsm/loaders/STLLoader.js");
      const loader = new STLLoader();
      const geometry = loader.parse(buffer);
      geometry.computeVertexNormals();
      const material = new THREE.MeshStandardMaterial({
        color: "#a78bfa",
        roughness: 0.45,
        metalness: 0.1,
      });
      const mesh = new THREE.Mesh(geometry, material);
      rootGroup.add(mesh);
    } else if (format === "fbx") {
      const { FBXLoader } = await import("three/examples/jsm/loaders/FBXLoader.js");
      const loader = new FBXLoader();
      const parsed = loader.parse(buffer, resourcePath);
      rootGroup = parsed;
      animations = parsed.animations ?? [];
    }
  } catch (err) {
    if (err instanceof ModelLoaderError) throw err;
    throw new ModelLoaderError(
      "PARSE_ERROR",
      `Failed to parse ${format.toUpperCase()} model: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  centerAndNormalizeModel(rootGroup);

  return {
    scene: rootGroup,
    animations,
    format,
    fileSizeBytes: buffer.byteLength,
  };
}

export async function loadModelFromUrl(
  url: string,
  explicitFormat?: ModelFormat,
  signal?: AbortSignal,
): Promise<LoadedModelResult> {
  const format = explicitFormat ?? detectModelFormat(url);
  if (!format) {
    throw new ModelLoaderError(
      "UNSUPPORTED_FORMAT",
      "Could not detect 3D file format from URL.",
    );
  }
  if (!isPreviewableFormat(format)) {
    throw new ModelLoaderError(
      "UNSUPPORTED_FORMAT",
      `Format "${format.toUpperCase()}" is download-compatible only. Live 3D preview supports GLB, GLTF, OBJ, STL, and FBX.`,
    );
  }

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    throw new ModelLoaderError(
      "NETWORK_ERROR",
      `Could not download 3D model: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  if (!response.ok) {
    throw new ModelLoaderError(
      "NETWORK_ERROR",
      `Model download failed with HTTP ${response.status}`,
    );
  }

  const contentLengthHeader = response.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > MAX_MODEL_FILE_BYTES) {
      throw new ModelLoaderError(
        "FILE_TOO_LARGE",
        `Model exceeds maximum preview limit (${Math.round(declaredBytes / (1024 * 1024))} MB > 50 MB).`,
      );
    }
  }

  const buffer = await response.arrayBuffer();
  const slashIdx = url.lastIndexOf("/");
  const resourcePath = slashIdx >= 0 ? url.slice(0, slashIdx + 1) : "/";

  return parseModelBuffer(buffer, format, resourcePath);
}
