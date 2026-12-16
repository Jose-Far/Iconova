"use client";

import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { loadModelFromUrl, ModelLoaderError } from "@/lib/viewer/model-loader";
import {
  applyMaterialOverrides,
  disposeObject3D,
  extractSceneMetadata,
  type OriginalMaterialState,
} from "@/lib/viewer/model-metadata";
import {
  LIGHTING_PRESETS,
  type AnimationClipSummary,
  type AnimationControlState,
  type ExtractedModelMetadata,
  type ModelFormat,
  type ViewerConfig,
} from "@/lib/viewer/viewer-types";

interface ViewerCanvasProps {
  modelUrl: string;
  format: ModelFormat;
  config: ViewerConfig;
  animationState: AnimationControlState;
  resetCameraNonce: number;
  resetAnimationNonce: number;
  onLoadStart: () => void;
  onLoaded: (metadata: ExtractedModelMetadata, clips: AnimationClipSummary[]) => void;
  onError: (message: string) => void;
}

interface SceneContentProps {
  modelUrl: string;
  format: ModelFormat;
  config: ViewerConfig;
  animationState: AnimationControlState;
  resetCameraNonce: number;
  resetAnimationNonce: number;
  onLoadStart: () => void;
  onLoaded: (metadata: ExtractedModelMetadata, clips: AnimationClipSummary[]) => void;
  onError: (message: string) => void;
}

function LoadedModelObject({
  modelUrl,
  format,
  config,
  animationState,
  resetCameraNonce,
  resetAnimationNonce,
  onLoadStart,
  onLoaded,
  onError,
}: SceneContentProps) {
  const [loaded, setLoaded] = useState<{
    scene: THREE.Group;
    clips: THREE.AnimationClip[];
  } | null>(null);

  const originalsRef = useRef<WeakMap<THREE.Material, OriginalMaterialState>>(
    new WeakMap(),
  );
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();

  const onLoadStartRef = useRef(onLoadStart);
  const onLoadedRef = useRef(onLoaded);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onLoadStartRef.current = onLoadStart;
    onLoadedRef.current = onLoaded;
    onErrorRef.current = onError;
  }, [onLoadStart, onLoaded, onError]);

  useEffect(() => {
    let cancelled = false;
    const abortController = new AbortController();
    let currentScene: THREE.Group | null = null;

    Promise.resolve().then(() => {
      if (!cancelled) onLoadStartRef.current();
    });

    loadModelFromUrl(modelUrl, format, abortController.signal)
      .then((result) => {
        if (cancelled) {
          disposeObject3D(result.scene);
          return;
        }
        currentScene = result.scene;
        originalsRef.current = new WeakMap();
        const metadata = extractSceneMetadata(
          result.scene,
          result.animations,
          result.format,
          result.fileSizeBytes,
        );
        const clipSummaries: AnimationClipSummary[] = result.animations.map(
          (clip, idx) => ({
            name: clip.name || `Clip ${idx + 1}`,
            duration: Number.isFinite(clip.duration) ? clip.duration : 0,
          }),
        );
        setLoaded({ scene: result.scene, clips: result.animations });
        onLoadedRef.current(metadata, clipSummaries);
      })
      .catch((err: unknown) => {
        if (cancelled || abortController.signal.aborted) return;
        const msg =
          err instanceof ModelLoaderError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Failed to load 3D model.";
        onErrorRef.current(msg);
      });

    return () => {
      cancelled = true;
      abortController.abort();
      if (mixerRef.current && currentScene) {
        mixerRef.current.stopAllAction();
        mixerRef.current.uncacheRoot(currentScene);
        mixerRef.current = null;
      }
      activeActionRef.current = null;
      if (currentScene) {
        disposeObject3D(currentScene);
      }
    };
  }, [modelUrl, format]);

  useEffect(() => {
    if (!loaded) return;
    applyMaterialOverrides(
      loaded.scene,
      {
        wireframe: config.wireframe,
        roughness: config.roughnessOverride,
        metalness: config.metalnessOverride,
      },
      originalsRef.current,
    );
  }, [loaded, config.wireframe, config.roughnessOverride, config.metalnessOverride]);

  useEffect(() => {
    if (!loaded || loaded.clips.length === 0) {
      return;
    }

    const mixer = new THREE.AnimationMixer(loaded.scene);
    mixerRef.current = mixer;

    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(loaded.scene);
      if (mixerRef.current === mixer) {
        mixerRef.current = null;
      }
      activeActionRef.current = null;
    };
  }, [loaded]);

  useEffect(() => {
    const mixer = mixerRef.current;
    if (!mixer || !loaded || loaded.clips.length === 0) return;

    const targetName = animationState.selectedClip ?? loaded.clips[0]?.name ?? "";
    const clip =
      loaded.clips.find((c, idx) => (c.name || `Clip ${idx + 1}`) === targetName) ??
      loaded.clips[0];

    if (!clip) return;

    mixer.stopAllAction();
    const action = mixer.clipAction(clip);
    action.setLoop(animationState.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    action.clampWhenFinished = !animationState.loop;
    action.reset();
    action.play();
    action.paused = !animationState.isPlaying;
    activeActionRef.current = action;
  }, [
    loaded,
    animationState.selectedClip,
    animationState.loop,
    animationState.isPlaying,
    resetAnimationNonce,
  ]);

  useFrame((_, delta) => {
    const mixer = mixerRef.current;
    if (mixer && animationState.isPlaying) {
      mixer.update(delta * animationState.playbackSpeed);
    }
  });

  useEffect(() => {
    if (resetCameraNonce === 0) return;
    camera.position.set(0, 1.35, 3.8);
    camera.lookAt(0, 0, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [camera, resetCameraNonce]);

  const preset = LIGHTING_PRESETS[config.lightingPreset];
  const gridColorMain = useMemo(() => new THREE.Color("#6366f1"), []);
  const gridColorSub = useMemo(() => new THREE.Color("#3f3f46"), []);

  return (
    <>
      <ambientLight intensity={config.ambientIntensity} />
      <directionalLight
        position={[4, 6, 4]}
        intensity={config.directionalIntensity}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-4, 2.5, -4]}
        intensity={preset.fillIntensity}
        color="#e0f2fe"
      />
      <pointLight position={[0, -2.2, 2.5]} intensity={0.35} color="#c4b5fd" />

      <Environment resolution={128} frames={1}>
        <Lightformer
          form="ring"
          intensity={1.8}
          color="#ffffff"
          position={[0, 4.5, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[7, 7, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.3}
          color="#e0e7ff"
          position={[-4, 2.2, 3.2]}
          scale={[4.5, 4.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#bae6fd"
          position={[4.2, 1.5, -3]}
          scale={[4.5, 4.5, 1]}
        />
      </Environment>

      {loaded && <primitive object={loaded.scene} />}

      {/* Soft product-studio contact shadow plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.24, 0]} receiveShadow>
        <planeGeometry args={[9, 9]} />
        <shadowMaterial transparent opacity={0.18} />
      </mesh>

      {config.showGrid && (
        <gridHelper
          args={[8, 16, gridColorMain, gridColorSub]}
          position={[0, -1.25, 0]}
        />
      )}
      {config.showAxes && <axesHelper args={[1.8]} />}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.85}
        enablePan
        enableZoom
        minDistance={1.4}
        maxDistance={10}
        autoRotate={config.autoRotate}
        autoRotateSpeed={1.4}
      />
    </>
  );
}

export default function ViewerCanvas({
  modelUrl,
  format,
  config,
  animationState,
  resetCameraNonce,
  resetAnimationNonce,
  onLoadStart,
  onLoaded,
  onError,
}: ViewerCanvasProps) {
  const isTransparent = config.backgroundColor === "transparent";
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = config.exposure;
    }
  }, [config.exposure]);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      onCreated={({ gl }) => {
        rendererRef.current = gl;
        gl.toneMappingExposure = config.exposure;
      }}
      gl={{
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance",
      }}
      camera={{ position: [0, 1.35, 3.8], fov: 42, near: 0.1, far: 100 }}
      style={{
        background: isTransparent ? "transparent" : config.backgroundColor,
      }}
      className="h-full w-full"
    >
      <LoadedModelObject
        modelUrl={modelUrl}
        format={format}
        config={config}
        animationState={animationState}
        resetCameraNonce={resetCameraNonce}
        resetAnimationNonce={resetAnimationNonce}
        onLoadStart={onLoadStart}
        onLoaded={onLoaded}
        onError={onError}
      />
    </Canvas>
  );
}
