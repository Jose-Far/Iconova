"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function StudioParticles() {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, colors } = useMemo(() => {
    const count = 90;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color("#7c3aed");
    const c2 = new THREE.Color("#38bdf8");
    const c3 = new THREE.Color("#c084fc");

    for (let i = 0; i < count; i++) {
      // Deterministic golden-ratio spiral distribution for clean hydration/perf
      const t = i / count;
      const angle = i * 2.39996;
      const radius = 2.2 + Math.sqrt(t) * 4.5;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = ((i % 13) - 6) * 0.42;
      pos[i * 3 + 2] = Math.sin(angle) * radius * 0.55 - 1.5;

      const picked = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
      col[i * 3] = picked.r;
      col[i * 3 + 1] = picked.g;
      col[i * 3 + 2] = picked.b;
    }

    return { positions: pos, colors: col };
  }, []);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y += delta * 0.035;
    pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.14;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.055}
        vertexColors
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

export default function HeroScene3D() {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 6.2], fov: 45 }}
      gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
      className="pointer-events-none h-full w-full"
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 4]} intensity={0.9} color="#e0e7ff" />
      <StudioParticles />
    </Canvas>
  );
}
