import * as THREE from "three";
import type { ExtractedModelMetadata, ModelFormat } from "@/lib/viewer/viewer-types";

export interface OriginalMaterialState {
  wireframe: boolean;
  roughness?: number;
  metalness?: number;
}

const TEXTURE_SLOTS = [
  "map",
  "normalMap",
  "roughnessMap",
  "metalnessMap",
  "aoMap",
  "emissiveMap",
  "alphaMap",
  "bumpMap",
  "displacementMap",
] as const;

export function formatFileSize(bytes?: number): string {
  if (bytes === undefined || !Number.isFinite(bytes) || bytes <= 0) {
    return "Not available";
  }
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function extractSceneMetadata(
  root: THREE.Object3D,
  animations: THREE.AnimationClip[],
  format: ModelFormat,
  fileSizeBytes?: number,
): ExtractedModelMetadata {
  let vertexCount = 0;
  let triangleCount = 0;
  let meshCount = 0;
  const uniqueMaterials = new Set<THREE.Material>();

  root.updateMatrixWorld(true);

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount++;
      const geometry = obj.geometry;
      if (geometry instanceof THREE.BufferGeometry) {
        const posAttr = geometry.getAttribute("position");
        if (posAttr) {
          vertexCount += posAttr.count;
        }
        if (geometry.index) {
          triangleCount += Math.round(geometry.index.count / 3);
        } else if (posAttr) {
          triangleCount += Math.round(posAttr.count / 3);
        }
      }

      if (Array.isArray(obj.material)) {
        for (const mat of obj.material) {
          if (mat) uniqueMaterials.add(mat);
        }
      } else if (obj.material) {
        uniqueMaterials.add(obj.material);
      }
    }
  });

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  if (!box.isEmpty()) {
    box.getSize(size);
  }

  return {
    format,
    fileSizeBytes,
    triangleCount,
    vertexCount,
    materialCount: uniqueMaterials.size,
    meshCount,
    animationCount: animations.length,
    animationNames: animations.map((clip, idx) => clip.name || `Clip ${idx + 1}`),
    boundingBox: {
      width: Number(size.x.toFixed(3)),
      height: Number(size.y.toFixed(3)),
      depth: Number(size.z.toFixed(3)),
    },
  };
}

export function centerAndNormalizeModel(
  root: THREE.Object3D,
  targetExtent = 2.2,
): { scale: number; center: [number, number, number] } {
  root.position.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) {
    return { scale: 1, center: [0, 0, 0] };
  }

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z);
  const scale = maxDim > 0 ? targetExtent / maxDim : 1;

  root.scale.setScalar(scale);
  root.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
  root.updateMatrixWorld(true);

  return {
    scale,
    center: [
      Number(center.x.toFixed(3)),
      Number(center.y.toFixed(3)),
      Number(center.z.toFixed(3)),
    ],
  };
}

export function applyMaterialOverrides(
  root: THREE.Object3D,
  overrides: {
    wireframe: boolean;
    roughness: number | null;
    metalness: number | null;
  },
  originals: WeakMap<THREE.Material, OriginalMaterialState>,
): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      if (!originals.has(mat)) {
        const std = mat as THREE.MeshStandardMaterial;
        originals.set(mat, {
          wireframe: "wireframe" in mat ? Boolean(mat.wireframe) : false,
          roughness: typeof std.roughness === "number" ? std.roughness : undefined,
          metalness: typeof std.metalness === "number" ? std.metalness : undefined,
        });
      }

      const base = originals.get(mat)!;
      if ("wireframe" in mat) {
        (mat as THREE.MeshStandardMaterial).wireframe =
          overrides.wireframe || base.wireframe;
      }

      const std = mat as THREE.MeshStandardMaterial;
      if (typeof std.roughness === "number") {
        std.roughness =
          overrides.roughness !== null
            ? overrides.roughness
            : (base.roughness ?? std.roughness);
      }
      if (typeof std.metalness === "number") {
        std.metalness =
          overrides.metalness !== null
            ? overrides.metalness
            : (base.metalness ?? std.metalness);
      }
      mat.needsUpdate = true;
    }
  });
}

function disposeMaterial(mat: THREE.Material): void {
  const record = mat as unknown as Record<string, unknown>;
  for (const slot of TEXTURE_SLOTS) {
    const tex = record[slot];
    if (tex instanceof THREE.Texture) {
      tex.dispose();
    }
  }
  mat.dispose();
}

export function disposeObject3D(root: THREE.Object3D | null | undefined): void {
  if (!root) return;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) {
        for (const mat of obj.material) {
          if (mat) disposeMaterial(mat);
        }
      } else if (obj.material) {
        disposeMaterial(obj.material);
      }
    }
  });
}
