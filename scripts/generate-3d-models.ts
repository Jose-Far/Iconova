import fs from "node:fs";
import path from "node:path";

/**
 * Pure Node.js glTF 2.0 Binary (.glb) generator for starter 3D clay icons.
 * Builds valid triangulated 3D meshes with normals, PBR clay materials,
 * and optional keyframe animation clips so the Three.js viewer renders real models.
 */

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface MeshPart {
  name: string;
  positions: number[];
  normals: number[];
  indices: number[];
  color: [number, number, number, number];
  roughness?: number;
  metallic?: number;
}

function createSphere(
  name: string,
  radius: number,
  center: Vec3,
  color: [number, number, number, number],
  scale: Vec3 = { x: 1, y: 1, z: 1 },
  latSeg = 18,
  lonSeg = 24,
  roughness = 0.55,
  metallic = 0.05,
): MeshPart {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let lat = 0; lat <= latSeg; lat++) {
    const theta = (lat * Math.PI) / latSeg;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    for (let lon = 0; lon <= lonSeg; lon++) {
      const phi = (lon * 2 * Math.PI) / lonSeg;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      const nx = cosP * sinT;
      const ny = cosT;
      const nz = sinP * sinT;

      positions.push(
        center.x + radius * scale.x * nx,
        center.y + radius * scale.y * ny,
        center.z + radius * scale.z * nz,
      );
      const invLen = 1 / Math.hypot(nx / scale.x, ny / scale.y, nz / scale.z) || 1;
      normals.push(
        (nx / scale.x) * invLen,
        (ny / scale.y) * invLen,
        (nz / scale.z) * invLen,
      );
    }
  }

  for (let lat = 0; lat < latSeg; lat++) {
    for (let lon = 0; lon < lonSeg; lon++) {
      const first = lat * (lonSeg + 1) + lon;
      const second = first + lonSeg + 1;
      indices.push(first, second, first + 1);
      indices.push(second, second + 1, first + 1);
    }
  }

  return { name, positions, normals, indices, color, roughness, metallic };
}

function createBox(
  name: string,
  size: Vec3,
  center: Vec3,
  color: [number, number, number, number],
  roughness = 0.5,
  metallic = 0.05,
): MeshPart {
  const hx = size.x / 2;
  const hy = size.y / 2;
  const hz = size.z / 2;

  const faces: Array<{
    n: [number, number, number];
    corners: [number, number, number][];
  }> = [
    {
      n: [0, 0, 1],
      corners: [
        [-hx, -hy, hz],
        [hx, -hy, hz],
        [hx, hy, hz],
        [-hx, hy, hz],
      ],
    },
    {
      n: [0, 0, -1],
      corners: [
        [hx, -hy, -hz],
        [-hx, -hy, -hz],
        [-hx, hy, -hz],
        [hx, hy, -hz],
      ],
    },
    {
      n: [0, 1, 0],
      corners: [
        [-hx, hy, hz],
        [hx, hy, hz],
        [hx, hy, -hz],
        [-hx, hy, -hz],
      ],
    },
    {
      n: [0, -1, 0],
      corners: [
        [-hx, -hy, -hz],
        [hx, -hy, -hz],
        [hx, -hy, hz],
        [-hx, -hy, hz],
      ],
    },
    {
      n: [1, 0, 0],
      corners: [
        [hx, -hy, hz],
        [hx, -hy, -hz],
        [hx, hy, -hz],
        [hx, hy, hz],
      ],
    },
    {
      n: [-1, 0, 0],
      corners: [
        [-hx, -hy, -hz],
        [-hx, -hy, hz],
        [-hx, hy, hz],
        [-hx, hy, -hz],
      ],
    },
  ];

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  faces.forEach((face, fi) => {
    const base = fi * 4;
    for (const [cx, cy, cz] of face.corners) {
      positions.push(center.x + cx, center.y + cy, center.z + cz);
      normals.push(face.n[0], face.n[1], face.n[2]);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  return { name, positions, normals, indices, color, roughness, metallic };
}

function createCylinder(
  name: string,
  radiusTop: number,
  radiusBottom: number,
  height: number,
  center: Vec3,
  color: [number, number, number, number],
  radialSeg = 20,
  roughness = 0.5,
  metallic = 0.08,
): MeshPart {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const halfH = height / 2;

  for (let i = 0; i <= radialSeg; i++) {
    const theta = (i * 2 * Math.PI) / radialSeg;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);

    // Top ring
    positions.push(
      center.x + radiusTop * cos,
      center.y + halfH,
      center.z + radiusTop * sin,
    );
    normals.push(cos, 0.15, sin);
    // Bottom ring
    positions.push(
      center.x + radiusBottom * cos,
      center.y - halfH,
      center.z + radiusBottom * sin,
    );
    normals.push(cos, 0.15, sin);
  }

  for (let i = 0; i < radialSeg; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  // Caps
  const topCenterIdx = positions.length / 3;
  positions.push(center.x, center.y + halfH, center.z);
  normals.push(0, 1, 0);
  const botCenterIdx = positions.length / 3;
  positions.push(center.x, center.y - halfH, center.z);
  normals.push(0, -1, 0);

  for (let i = 0; i < radialSeg; i++) {
    indices.push(topCenterIdx, i * 2, (i + 1) * 2);
    indices.push(botCenterIdx, (i + 1) * 2 + 1, i * 2 + 1);
  }

  return { name, positions, normals, indices, color, roughness, metallic };
}

function encodeGlb(
  parts: MeshPart[],
  options?: { animatedFloat?: boolean; animationName?: string },
): Buffer {
  const buffers: Buffer[] = [];
  const bufferViews: Array<{
    buffer: number;
    byteOffset: number;
    byteLength: number;
    target?: number;
  }> = [];
  const accessors: Array<{
    bufferView: number;
    componentType: number;
    count: number;
    type: string;
    min?: number[];
    max?: number[];
  }> = [];
  const materials: Array<Record<string, unknown>> = [];
  const meshes: Array<Record<string, unknown>> = [];
  const nodes: Array<Record<string, unknown>> = [];

  let byteOffset = 0;
  const appendChunk = (buf: Buffer, target?: number): number => {
    const paddedLen = Math.ceil(buf.length / 4) * 4;
    const padded =
      paddedLen === buf.length
        ? buf
        : Buffer.concat([buf, Buffer.alloc(paddedLen - buf.length)]);
    buffers.push(padded);
    const viewIndex = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset,
      byteLength: buf.length,
      ...(target ? { target } : {}),
    });
    byteOffset += padded.length;
    return viewIndex;
  };

  parts.forEach((part, idx) => {
    const posArr = new Float32Array(part.positions);
    const normArr = new Float32Array(part.normals);
    const idxArr = new Uint16Array(part.indices);

    let minX = Infinity,
      minY = Infinity,
      minZ = Infinity;
    let maxX = -Infinity,
      maxY = -Infinity,
      maxZ = -Infinity;
    for (let i = 0; i < posArr.length; i += 3) {
      if (posArr[i] < minX) minX = posArr[i];
      if (posArr[i + 1] < minY) minY = posArr[i + 1];
      if (posArr[i + 2] < minZ) minZ = posArr[i + 2];
      if (posArr[i] > maxX) maxX = posArr[i];
      if (posArr[i + 1] > maxY) maxY = posArr[i + 1];
      if (posArr[i + 2] > maxZ) maxZ = posArr[i + 2];
    }

    const posView = appendChunk(Buffer.from(posArr.buffer), 34962);
    const normView = appendChunk(Buffer.from(normArr.buffer), 34962);
    const idxView = appendChunk(Buffer.from(idxArr.buffer), 34963);

    const posAcc = accessors.length;
    accessors.push({
      bufferView: posView,
      componentType: 5126,
      count: posArr.length / 3,
      type: "VEC3",
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    });

    const normAcc = accessors.length;
    accessors.push({
      bufferView: normView,
      componentType: 5126,
      count: normArr.length / 3,
      type: "VEC3",
    });

    const idxAcc = accessors.length;
    accessors.push({
      bufferView: idxView,
      componentType: 5123,
      count: idxArr.length,
      type: "SCALAR",
    });

    materials.push({
      name: `${part.name}-mat`,
      pbrMetallicRoughness: {
        baseColorFactor: part.color,
        metallicFactor: part.metallic ?? 0.08,
        roughnessFactor: part.roughness ?? 0.5,
      },
    });

    meshes.push({
      name: part.name,
      primitives: [
        {
          attributes: { POSITION: posAcc, NORMAL: normAcc },
          indices: idxAcc,
          material: idx,
        },
      ],
    });

    nodes.push({
      name: part.name,
      mesh: idx,
    });
  });

  // Root group node containing all part nodes
  const rootNodeIndex = nodes.length;
  nodes.push({
    name: "ClayIconRoot",
    children: parts.map((_, i) => i),
  });

  const animations: Array<Record<string, unknown>> = [];
  if (options?.animatedFloat) {
    const times = new Float32Array([0, 0.5, 1.0, 1.5, 2.0]);
    const translations = new Float32Array([
      0, 0, 0, 0, 0.12, 0, 0, 0, 0, 0, -0.08, 0, 0, 0, 0,
    ]);
    const timeView = appendChunk(Buffer.from(times.buffer));
    const transView = appendChunk(Buffer.from(translations.buffer));

    const timeAcc = accessors.length;
    accessors.push({
      bufferView: timeView,
      componentType: 5126,
      count: times.length,
      type: "SCALAR",
      min: [0],
      max: [2.0],
    });

    const transAcc = accessors.length;
    accessors.push({
      bufferView: transView,
      componentType: 5126,
      count: times.length,
      type: "VEC3",
    });

    animations.push({
      name: options.animationName ?? "FloatIdle",
      samplers: [
        {
          input: timeAcc,
          output: transAcc,
          interpolation: "LINEAR",
        },
      ],
      channels: [
        {
          sampler: 0,
          target: {
            node: rootNodeIndex,
            path: "translation",
          },
        },
      ],
    });
  }

  const gltfJson: Record<string, unknown> = {
    asset: {
      version: "2.0",
      generator: "ClayDrop 3D GLB Generator",
    },
    scene: 0,
    scenes: [{ name: "Scene", nodes: [rootNodeIndex] }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: byteOffset }],
    ...(animations.length > 0 ? { animations } : {}),
  };

  const jsonBytes = Buffer.from(JSON.stringify(gltfJson), "utf8");
  const jsonPadLen = Math.ceil(jsonBytes.length / 4) * 4;
  const jsonChunk =
    jsonPadLen === jsonBytes.length
      ? jsonBytes
      : Buffer.concat([jsonBytes, Buffer.alloc(jsonPadLen - jsonBytes.length, 0x20)]);

  const binChunk = Buffer.concat(buffers);

  const totalLength = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
  const header = Buffer.alloc(12);
  header.write("glTF", 0, 4, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunk.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binChunk.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);

  return Buffer.concat([header, jsonHeader, jsonChunk, binHeader, binChunk]);
}

const MODELS: Record<string, { parts: MeshPart[]; animated?: string }> = {
  rocket: {
    animated: "RocketHover",
    parts: [
      createSphere("Fuselage", 0.42, { x: 0, y: 0.15, z: 0 }, [0.92, 0.94, 0.98, 1], {
        x: 1,
        y: 1.85,
        z: 1,
      }),
      createCylinder(
        "NoseCone",
        0.02,
        0.34,
        0.52,
        { x: 0, y: 0.85, z: 0 },
        [0.55, 0.32, 0.96, 1],
      ),
      createSphere(
        "Porthole",
        0.17,
        { x: 0, y: 0.28, z: 0.36 },
        [0.23, 0.51, 0.96, 1],
        { x: 1, y: 1, z: 0.45 },
        16,
        20,
        0.2,
        0.25,
      ),
      createBox(
        "FinLeft",
        { x: 0.34, y: 0.44, z: 0.1 },
        { x: -0.42, y: -0.45, z: 0 },
        [0.22, 0.52, 0.98, 1],
      ),
      createBox(
        "FinRight",
        { x: 0.34, y: 0.44, z: 0.1 },
        { x: 0.42, y: -0.45, z: 0 },
        [0.22, 0.52, 0.98, 1],
      ),
      createCylinder(
        "Thruster",
        0.24,
        0.18,
        0.22,
        { x: 0, y: -0.68, z: 0 },
        [0.28, 0.33, 0.41, 1],
      ),
      createSphere("Flame", 0.22, { x: 0, y: -0.92, z: 0 }, [0.98, 0.58, 0.12, 1], {
        x: 0.85,
        y: 1.35,
        z: 0.85,
      }),
    ],
  },
  shield: {
    parts: [
      createBox(
        "ShieldPlate",
        { x: 1.15, y: 1.35, z: 0.28 },
        { x: 0, y: 0.08, z: 0 },
        [0.31, 0.27, 0.9, 1],
      ),
      createSphere("ShieldCore", 0.55, { x: 0, y: 0.05, z: 0.1 }, [0.55, 0.36, 0.96, 1], {
        x: 0.95,
        y: 1.15,
        z: 0.35,
      }),
      createBox(
        "CheckmarkA",
        { x: 0.16, y: 0.42, z: 0.14 },
        { x: -0.1, y: -0.02, z: 0.24 },
        [0.98, 0.98, 1, 1],
      ),
      createBox(
        "CheckmarkB",
        { x: 0.48, y: 0.16, z: 0.14 },
        { x: 0.12, y: 0.08, z: 0.24 },
        [0.98, 0.98, 1, 1],
      ),
    ],
  },
  lightbulb: {
    animated: "WarmPulse",
    parts: [
      createSphere(
        "BulbGlobe",
        0.62,
        { x: 0, y: 0.32, z: 0 },
        [0.98, 0.82, 0.16, 1],
        { x: 1, y: 1.08, z: 1 },
        20,
        28,
        0.35,
        0.05,
      ),
      createCylinder(
        "BulbNeck",
        0.34,
        0.28,
        0.36,
        { x: 0, y: -0.34, z: 0 },
        [0.96, 0.72, 0.12, 1],
      ),
      createCylinder(
        "Socket",
        0.26,
        0.24,
        0.32,
        { x: 0, y: -0.66, z: 0 },
        [0.58, 0.64, 0.72, 1],
        20,
        0.4,
        0.35,
      ),
      createSphere("CapTip", 0.16, { x: 0, y: -0.84, z: 0 }, [0.32, 0.37, 0.45, 1]),
    ],
  },
  wallet: {
    parts: [
      createBox(
        "Card",
        { x: 0.95, y: 0.58, z: 0.08 },
        { x: 0.05, y: 0.46, z: -0.12 },
        [0.14, 0.78, 0.92, 1],
      ),
      createBox(
        "WalletBody",
        { x: 1.38, y: 0.92, z: 0.42 },
        { x: 0, y: -0.08, z: 0 },
        [0.46, 0.22, 0.86, 1],
      ),
      createBox(
        "ClaspFlap",
        { x: 0.48, y: 0.36, z: 0.48 },
        { x: 0.48, y: -0.08, z: 0.02 },
        [0.36, 0.15, 0.72, 1],
      ),
      createSphere(
        "ClaspButton",
        0.11,
        { x: 0.48, y: -0.08, z: 0.27 },
        [0.98, 0.82, 0.2, 1],
        { x: 1, y: 1, z: 0.5 },
      ),
    ],
  },
  "chat-bubble": {
    parts: [
      createSphere("BubbleBody", 0.76, { x: 0, y: 0.1, z: 0 }, [0.23, 0.51, 0.96, 1], {
        x: 1.18,
        y: 0.88,
        z: 0.55,
      }),
      createCylinder(
        "BubbleTail",
        0.22,
        0.04,
        0.38,
        { x: -0.52, y: -0.56, z: 0 },
        [0.18, 0.42, 0.88, 1],
      ),
      createSphere("Dot1", 0.1, { x: -0.32, y: 0.1, z: 0.4 }, [1, 1, 1, 1]),
      createSphere("Dot2", 0.1, { x: 0, y: 0.1, z: 0.42 }, [1, 1, 1, 1]),
      createSphere("Dot3", 0.1, { x: 0.32, y: 0.1, z: 0.4 }, [1, 1, 1, 1]),
    ],
  },
  heart: {
    animated: "Heartbeat",
    parts: [
      createSphere("LeftLobe", 0.46, { x: -0.3, y: 0.22, z: 0 }, [0.92, 0.16, 0.34, 1], {
        x: 1,
        y: 1,
        z: 0.72,
      }),
      createSphere("RightLobe", 0.46, { x: 0.3, y: 0.22, z: 0 }, [0.92, 0.16, 0.34, 1], {
        x: 1,
        y: 1,
        z: 0.72,
      }),
      createCylinder(
        "LowerTip",
        0.52,
        0.05,
        0.76,
        { x: 0, y: -0.22, z: 0 },
        [0.85, 0.12, 0.28, 1],
      ),
    ],
  },
  cloud: {
    animated: "CloudDrift",
    parts: [
      createSphere("PuffCenter", 0.48, { x: 0, y: 0.24, z: 0 }, [0.92, 0.95, 0.98, 1], {
        x: 1,
        y: 1,
        z: 0.82,
      }),
      createSphere("PuffLeft", 0.38, { x: -0.45, y: 0.02, z: 0 }, [0.88, 0.92, 0.96, 1], {
        x: 1,
        y: 1,
        z: 0.8,
      }),
      createSphere("PuffRight", 0.4, { x: 0.45, y: 0.05, z: 0 }, [0.88, 0.92, 0.96, 1], {
        x: 1,
        y: 1,
        z: 0.8,
      }),
      createBox(
        "CloudBase",
        { x: 1.15, y: 0.45, z: 0.58 },
        { x: 0, y: -0.14, z: 0 },
        [0.86, 0.9, 0.95, 1],
      ),
    ],
  },
  lock: {
    parts: [
      createBox(
        "LockBody",
        { x: 1.05, y: 0.88, z: 0.44 },
        { x: 0, y: -0.22, z: 0 },
        [0.39, 0.4, 0.95, 1],
      ),
      createCylinder(
        "ShackleLeft",
        0.11,
        0.11,
        0.56,
        { x: -0.28, y: 0.44, z: 0 },
        [0.76, 0.81, 0.88, 1],
        16,
        0.35,
        0.4,
      ),
      createCylinder(
        "ShackleRight",
        0.11,
        0.11,
        0.56,
        { x: 0.28, y: 0.44, z: 0 },
        [0.76, 0.81, 0.88, 1],
        16,
        0.35,
        0.4,
      ),
      createBox(
        "ShackleTop",
        { x: 0.78, y: 0.22, z: 0.22 },
        { x: 0, y: 0.68, z: 0 },
        [0.76, 0.81, 0.88, 1],
        0.35,
        0.4,
      ),
      createSphere("Keyhole", 0.14, { x: 0, y: -0.18, z: 0.22 }, [1, 1, 1, 1]),
    ],
  },
  chart: {
    parts: [
      createBox(
        "ChartBase",
        { x: 1.48, y: 0.14, z: 0.46 },
        { x: 0, y: -0.62, z: 0 },
        [0.3, 0.36, 0.45, 1],
      ),
      createBox(
        "Bar1",
        { x: 0.32, y: 0.52, z: 0.32 },
        { x: -0.46, y: -0.29, z: 0 },
        [0.14, 0.72, 0.95, 1],
      ),
      createBox(
        "Bar2",
        { x: 0.32, y: 0.86, z: 0.32 },
        { x: 0, y: -0.12, z: 0 },
        [0.39, 0.4, 0.95, 1],
      ),
      createBox(
        "Bar3",
        { x: 0.32, y: 1.22, z: 0.32 },
        { x: 0.46, y: 0.06, z: 0 },
        [0.66, 0.33, 0.97, 1],
      ),
    ],
  },
  camera: {
    parts: [
      createBox(
        "TopBump",
        { x: 0.54, y: 0.24, z: 0.42 },
        { x: 0, y: 0.52, z: 0 },
        [0.45, 0.52, 0.62, 1],
      ),
      createBox(
        "CameraBody",
        { x: 1.38, y: 0.92, z: 0.52 },
        { x: 0, y: -0.02, z: 0 },
        [0.78, 0.83, 0.9, 1],
      ),
      createCylinder(
        "LensRing",
        0.36,
        0.36,
        0.22,
        { x: 0, y: -0.04, z: 0.28 },
        [0.92, 0.95, 0.98, 1],
      ),
      createSphere(
        "LensGlass",
        0.26,
        { x: 0, y: -0.04, z: 0.34 },
        [0.22, 0.24, 0.68, 1],
        { x: 1, y: 1, z: 0.55 },
        16,
        20,
        0.15,
        0.35,
      ),
      createSphere(
        "ShutterDot",
        0.08,
        { x: 0.46, y: 0.28, z: 0.26 },
        [0.96, 0.25, 0.37, 1],
      ),
    ],
  },
  bell: {
    animated: "BellRing",
    parts: [
      createSphere("TopRing", 0.12, { x: 0, y: 0.72, z: 0 }, [0.96, 0.62, 0.04, 1]),
      createCylinder(
        "BellCone",
        0.28,
        0.62,
        0.92,
        { x: 0, y: 0.16, z: 0 },
        [0.98, 0.75, 0.14, 1],
      ),
      createCylinder(
        "BellRim",
        0.66,
        0.66,
        0.16,
        { x: 0, y: -0.34, z: 0 },
        [0.96, 0.62, 0.04, 1],
      ),
      createSphere("Clapper", 0.18, { x: 0, y: -0.52, z: 0 }, [0.85, 0.46, 0.02, 1]),
    ],
  },
  gear: {
    parts: [
      createCylinder(
        "GearHub",
        0.58,
        0.58,
        0.34,
        { x: 0, y: 0, z: 0 },
        [0.55, 0.36, 0.96, 1],
      ),
      createBox(
        "ToothV",
        { x: 0.3, y: 1.48, z: 0.3 },
        { x: 0, y: 0, z: 0 },
        [0.62, 0.44, 0.98, 1],
      ),
      createBox(
        "ToothH",
        { x: 1.48, y: 0.3, z: 0.3 },
        { x: 0, y: 0, z: 0 },
        [0.62, 0.44, 0.98, 1],
      ),
      createSphere("CenterAxis", 0.24, { x: 0, y: 0, z: 0 }, [0.22, 0.18, 0.45, 1], {
        x: 1,
        y: 1,
        z: 1.55,
      }),
    ],
  },
};

function main() {
  const modelsDir = path.join(process.cwd(), "public", "models");
  fs.mkdirSync(modelsDir, { recursive: true });

  const iconsPath = path.join(process.cwd(), "data", "icons.json");
  const icons = JSON.parse(fs.readFileSync(iconsPath, "utf8")) as Array<
    Record<string, unknown>
  >;

  const updated = icons.map((icon) => {
    const slug = String(icon.slug);
    const spec = MODELS[slug];
    if (!spec) return icon;

    const glb = encodeGlb(spec.parts, {
      animatedFloat: Boolean(spec.animated),
      animationName: spec.animated,
    });
    const outPath = path.join(modelsDir, `${slug}.glb`);
    fs.writeFileSync(outPath, glb);

    console.log(
      `Generated ${slug}.glb (${glb.length} bytes, animated=${Boolean(spec.animated)})`,
    );

    return {
      ...icon,
      modelUrl: `/models/${slug}.glb`,
      modelFormat: "glb",
      modelSizeBytes: glb.length,
      author: "ClayDrop Studio",
      license: "Attribution Required",
    };
  });

  fs.writeFileSync(iconsPath, JSON.stringify(updated, null, 2) + "\n", "utf8");
  console.log(`Updated data/icons.json with ${updated.length} 3D GLB model entries.`);
}

main();
