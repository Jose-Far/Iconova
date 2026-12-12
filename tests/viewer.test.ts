import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as getAssetsRoute } from "@/app/api/assets/route";
import {
  detectModelFormat,
  isPreviewableFormat,
  loadModelFromUrl,
  MAX_MODEL_FILE_BYTES,
  ModelLoaderError,
  parseModelBuffer,
} from "@/lib/viewer/model-loader";
import {
  applyMaterialOverrides,
  centerAndNormalizeModel,
  disposeObject3D,
  extractSceneMetadata,
  formatFileSize,
  type OriginalMaterialState,
} from "@/lib/viewer/model-metadata";
import { DEFAULT_VIEWER_CONFIG, LIGHTING_PRESETS } from "@/lib/viewer/viewer-types";

function toArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

describe("Phase 4 — 3D format detection & configuration", () => {
  it("detects supported 3D extensions case-insensitively and ignores query strings", () => {
    expect(detectModelFormat("/models/rocket.glb")).toBe("glb");
    expect(detectModelFormat("https://cdn.example.com/scene.GLTF?v=2#mesh")).toBe("gltf");
    expect(detectModelFormat("/assets/icon.obj")).toBe("obj");
    expect(detectModelFormat("/assets/icon.stl")).toBe("stl");
    expect(detectModelFormat("/assets/icon.fbx")).toBe("fbx");
    expect(detectModelFormat("/assets/icon.usdz")).toBe("usdz");
    expect(detectModelFormat("/previews/rocket.webp")).toBeNull();
    expect(detectModelFormat("/downloads/noext")).toBeNull();
  });

  it("distinguishes live-previewable formats from download-only formats (USDZ)", () => {
    expect(isPreviewableFormat("glb")).toBe(true);
    expect(isPreviewableFormat("gltf")).toBe(true);
    expect(isPreviewableFormat("obj")).toBe(true);
    expect(isPreviewableFormat("stl")).toBe(true);
    expect(isPreviewableFormat("fbx")).toBe(true);
    expect(isPreviewableFormat("usdz")).toBe(false);
    expect(isPreviewableFormat(null)).toBe(false);
  });

  it("exposes expected viewer defaults and all four lighting presets", () => {
    expect(DEFAULT_VIEWER_CONFIG.lightingPreset).toBe("studio");
    expect(DEFAULT_VIEWER_CONFIG.backgroundColor).toBe("transparent");
    expect(DEFAULT_VIEWER_CONFIG.roughnessOverride).toBeNull();
    expect(DEFAULT_VIEWER_CONFIG.metalnessOverride).toBeNull();
    expect(Object.keys(LIGHTING_PRESETS)).toEqual(["studio", "soft", "bright", "dark"]);
  });
});

describe("Phase 4 — real 3D parsing, metadata extraction & animation detection", () => {
  it("parses real public/models/rocket.glb and detects its RocketHover animation clip", async () => {
    const filePath = path.join(process.cwd(), "public", "models", "rocket.glb");
    const fileBuffer = fs.readFileSync(filePath);
    const result = await parseModelBuffer(toArrayBuffer(fileBuffer), "glb");

    expect(result.format).toBe("glb");
    expect(result.fileSizeBytes).toBe(fileBuffer.byteLength);
    expect(result.animations.length).toBeGreaterThanOrEqual(1);
    expect(result.animations.some((c) => c.name === "RocketHover")).toBe(true);

    const meta = extractSceneMetadata(
      result.scene,
      result.animations,
      result.format,
      result.fileSizeBytes,
    );
    expect(meta.meshCount).toBeGreaterThan(0);
    expect(meta.triangleCount).toBeGreaterThan(0);
    expect(meta.vertexCount).toBeGreaterThan(0);
    expect(meta.materialCount).toBeGreaterThan(0);
    expect(meta.animationCount).toBe(result.animations.length);
    expect(meta.animationNames).toContain("RocketHover");
    expect(meta.boundingBox.width).toBeGreaterThan(0);
    expect(meta.boundingBox.height).toBeGreaterThan(0);
    expect(meta.boundingBox.depth).toBeGreaterThan(0);

    disposeObject3D(result.scene);
  });

  it("parses static public/models/shield.glb with zero animation clips", async () => {
    const filePath = path.join(process.cwd(), "public", "models", "shield.glb");
    const fileBuffer = fs.readFileSync(filePath);
    const result = await parseModelBuffer(toArrayBuffer(fileBuffer), "glb");

    const meta = extractSceneMetadata(
      result.scene,
      result.animations,
      "glb",
      fileBuffer.byteLength,
    );
    expect(meta.animationCount).toBe(0);
    expect(meta.animationNames).toEqual([]);
    expect(meta.triangleCount).toBeGreaterThan(0);

    disposeObject3D(result.scene);
  });

  it("parses OBJ and binary STL buffers cleanly", async () => {
    const objText = ["o Tri", "v 0 0 0", "v 1 0 0", "v 0 1 0", "f 1 2 3"].join("\n");
    const objBuffer = new TextEncoder().encode(objText).buffer;
    const objRes = await parseModelBuffer(objBuffer, "obj");
    const objMeta = extractSceneMetadata(objRes.scene, objRes.animations, "obj");
    expect(objMeta.triangleCount).toBe(1);
    expect(objMeta.meshCount).toBe(1);
    disposeObject3D(objRes.scene);

    // Construct a minimal valid binary STL (80-byte header + 4-byte count=1 + 50-byte triangle)
    const stl = new ArrayBuffer(84 + 50);
    const view = new DataView(stl);
    view.setUint32(80, 1, true);
    // vertex 1: (0,0,0), vertex 2: (1,0,0), vertex 3: (0,1,0)
    view.setFloat32(84 + 12, 0, true);
    view.setFloat32(84 + 24, 1, true);
    view.setFloat32(84 + 40, 1, true);
    const stlRes = await parseModelBuffer(stl, "stl");
    const stlMeta = extractSceneMetadata(stlRes.scene, stlRes.animations, "stl");
    expect(stlMeta.triangleCount).toBe(1);
    expect(stlMeta.vertexCount).toBe(3);
    disposeObject3D(stlRes.scene);
  });

  it("formats missing or invalid byte counts cleanly", () => {
    expect(formatFileSize(undefined)).toBe("Not available");
    expect(formatFileSize(0)).toBe("Not available");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(2 * 1024 * 1024)).toBe("2.00 MB");
  });
});

describe("Phase 4 — loader error handling", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects empty buffers, oversized files, malformed payloads, and non-previewable USDZ", async () => {
    await expect(parseModelBuffer(new ArrayBuffer(0), "glb")).rejects.toMatchObject({
      name: "ModelLoaderError",
      code: "PARSE_ERROR",
    });

    const oversizedStub = { byteLength: MAX_MODEL_FILE_BYTES + 1 } as ArrayBuffer;
    await expect(parseModelBuffer(oversizedStub, "glb")).rejects.toMatchObject({
      name: "ModelLoaderError",
      code: "FILE_TOO_LARGE",
    });

    const fakePayload = new TextEncoder().encode("USDZ").buffer;
    await expect(parseModelBuffer(fakePayload, "usdz")).rejects.toMatchObject({
      name: "ModelLoaderError",
      code: "UNSUPPORTED_FORMAT",
    });

    const badGlb = new TextEncoder().encode("not-a-valid-glb-file").buffer;
    await expect(parseModelBuffer(badGlb, "glb")).rejects.toBeInstanceOf(
      ModelLoaderError,
    );
  });

  it("handles HTTP errors, oversized content-length headers, and unknown URL extensions", async () => {
    await expect(loadModelFromUrl("/models/unknown.abc")).rejects.toMatchObject({
      code: "UNSUPPORTED_FORMAT",
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, { status: 404, statusText: "Not Found" }),
    );
    await expect(loadModelFromUrl("/models/missing.glb")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(new ArrayBuffer(8), {
        status: 200,
        headers: { "content-length": String(MAX_MODEL_FILE_BYTES + 1024) },
      }),
    );
    await expect(loadModelFromUrl("/models/huge.glb")).rejects.toMatchObject({
      code: "FILE_TOO_LARGE",
    });
  });
});

describe("Phase 4 — normalization, material overrides & disposal cleanup", () => {
  it("centers and normalizes model scale without distortion", () => {
    const group = new THREE.Group();
    const geom = new THREE.BoxGeometry(10, 4, 2);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.2 });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(10, 0, 0);
    group.add(mesh);

    const norm = centerAndNormalizeModel(group, 2.0);
    expect(norm.scale).toBeCloseTo(0.2, 2);
    const box = new THREE.Box3().setFromObject(group);
    const center = new THREE.Vector3();
    box.getCenter(center);
    expect(center.length()).toBeLessThan(0.01);

    disposeObject3D(group);
  });

  it("applies and reverts material overrides without permanently mutating base state", () => {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      wireframe: false,
      roughness: 0.65,
      metalness: 0.15,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    group.add(mesh);

    const originals = new WeakMap<THREE.Material, OriginalMaterialState>();
    applyMaterialOverrides(
      group,
      { wireframe: true, roughness: 0.1, metalness: 0.9 },
      originals,
    );
    expect(mat.wireframe).toBe(true);
    expect(mat.roughness).toBeCloseTo(0.1);
    expect(mat.metalness).toBeCloseTo(0.9);

    applyMaterialOverrides(
      group,
      { wireframe: false, roughness: null, metalness: null },
      originals,
    );
    expect(mat.wireframe).toBe(false);
    expect(mat.roughness).toBeCloseTo(0.65);
    expect(mat.metalness).toBeCloseTo(0.15);

    disposeObject3D(group);
  });

  it("disposes geometries, materials, and attached textures recursively", () => {
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    const mat = new THREE.MeshStandardMaterial({ map: tex });
    const geomSpy = vi.spyOn(geom, "dispose");
    const texSpy = vi.spyOn(tex, "dispose");
    const matSpy = vi.spyOn(mat, "dispose");

    const group = new THREE.Group();
    group.add(new THREE.Mesh(geom, mat));

    disposeObject3D(group);
    expect(geomSpy).toHaveBeenCalledTimes(1);
    expect(texSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);

    // Null-safe
    expect(() => disposeObject3D(null)).not.toThrow();
  });
});

describe("Phase 4 — /api/assets 3D repository integration", () => {
  it("returns 3D assets filtered by dimension=3d and format=glb", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/assets?dimension=3d&format=glb&limit=20&page=1",
    );
    const res = await getAssetsRoute(req);
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      total: number;
      items: Array<{
        slug: string;
        dimension: string;
        availableFormats: string[];
        files: Array<{ format: string; url: string }>;
      }>;
    };

    expect(body.total).toBe(12);
    expect(body.items.length).toBe(12);
    const rocket = body.items.find((item) => item.slug === "rocket");
    expect(rocket).toBeDefined();
    expect(rocket?.dimension).toBe("3d");
    expect(rocket?.availableFormats).toContain("glb");
    expect(
      rocket?.files.some((f) => f.format === "glb" && f.url === "/models/rocket.glb"),
    ).toBe(true);
  });
});
