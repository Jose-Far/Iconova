"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { getIconAltText, type IconItem } from "@/lib/sources";
import { useTray } from "@/components/TrayProvider";

interface ClusterNodeSpec {
  positionClass: string;
  sizeClass: string;
  depthX: number;
  depthY: number;
  tilt: number;
}

const CLUSTER_NODES: ClusterNodeSpec[] = [
  {
    positionClass: "top-6 left-[4%] lg:left-[6%]",
    sizeClass: "h-20 w-20 lg:h-24 lg:w-24",
    depthX: 26,
    depthY: 22,
    tilt: -6,
  },
  {
    positionClass: "top-44 left-[2%] lg:left-[9%]",
    sizeClass: "h-16 w-16 lg:h-20 lg:w-20",
    depthX: 14,
    depthY: 14,
    tilt: 5,
  },
  {
    positionClass: "bottom-10 left-[7%] lg:left-[13%]",
    sizeClass: "h-18 w-18 lg:h-22 lg:w-22",
    depthX: 20,
    depthY: 18,
    tilt: -4,
  },
  {
    positionClass: "top-8 right-[4%] lg:right-[6%]",
    sizeClass: "h-20 w-20 lg:h-24 lg:w-24",
    depthX: -24,
    depthY: 22,
    tilt: 6,
  },
  {
    positionClass: "top-48 right-[2%] lg:right-[9%]",
    sizeClass: "h-16 w-16 lg:h-20 lg:w-20",
    depthX: -14,
    depthY: 15,
    tilt: -5,
  },
  {
    positionClass: "bottom-10 right-[7%] lg:right-[13%]",
    sizeClass: "h-18 w-18 lg:h-22 lg:w-22",
    depthX: -20,
    depthY: 18,
    tilt: 4,
  },
];

interface FloatingNodeProps {
  icon: IconItem;
  spec: ClusterNodeSpec;
  index: number;
  smoothX: ReturnType<typeof useSpring>;
  smoothY: ReturnType<typeof useSpring>;
  interactive: boolean;
  onInspect: (icon: IconItem) => void;
}

function FloatingClusterNode({
  icon,
  spec,
  index,
  smoothX,
  smoothY,
  interactive,
  onInspect,
}: FloatingNodeProps) {
  const tx = useTransform(smoothX, [-0.5, 0.5], [-spec.depthX, spec.depthX]);
  const ty = useTransform(smoothY, [-0.5, 0.5], [-spec.depthY, spec.depthY]);
  const rotY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const rotX = useTransform(smoothY, [-0.5, 0.5], [10, -10]);
  const glowColor = icon.dominantColor || "#8B5CF6";

  return (
    <motion.button
      type="button"
      onClick={() => onInspect(icon)}
      aria-label={`Inspect floating ${icon.name} icon`}
      style={
        interactive
          ? {
              x: tx,
              y: ty,
              rotateX: rotX,
              rotateY: rotY,
              transformPerspective: 900,
              boxShadow: `0 18px 38px -14px ${glowColor}55, var(--shadow-glass)`,
            }
          : {
              boxShadow: `0 14px 28px -12px ${glowColor}40, var(--shadow-glass)`,
            }
      }
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={interactive ? { scale: 1.08, rotate: spec.tilt } : undefined}
      transition={{
        type: "spring",
        stiffness: 280,
        damping: 22,
        delay: index * 0.04,
      }}
      className={`glass-panel pointer-events-auto absolute hidden md:flex items-center justify-center rounded-3xl border p-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${spec.positionClass} ${spec.sizeClass}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-1.5 rounded-2xl opacity-55 blur-md"
        style={{
          background: `radial-gradient(circle, ${glowColor}38, transparent 70%)`,
        }}
      />
      <Image
        src={icon.preview}
        alt={getIconAltText(icon.name, icon.style)}
        width={500}
        height={500}
        priority
        className="relative z-[1] h-full w-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.28)]"
      />
    </motion.button>
  );
}

interface HeroFloatingUniverseProps {
  icons: IconItem[];
  containerRef: React.RefObject<HTMLElement | null>;
}

export function HeroFloatingUniverse({ icons, containerRef }: HeroFloatingUniverseProps) {
  const { openInspector } = useTray();
  const prefersReducedMotion = useReducedMotion();
  const [finePointer, setFinePointer] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 180, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 180, damping: 24 });

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine) and (hover: hover) and (min-width: 768px)");
    const sync = () => setFinePointer(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const interactive = finePointer && !prefersReducedMotion;

  useEffect(() => {
    if (!interactive) {
      mouseX.set(0);
      mouseY.set(0);
      return;
    }
    const container = containerRef.current;
    if (!container) return;

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      mouseX.set(nx);
      mouseY.set(ny);
    };

    const onLeave = () => {
      mouseX.set(0);
      mouseY.set(0);
    };

    container.addEventListener("pointermove", onMove, { passive: true });
    container.addEventListener("pointerleave", onLeave);
    return () => {
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
    };
  }, [containerRef, interactive, mouseX, mouseY]);

  const featured = icons.slice(0, CLUSTER_NODES.length);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="mx-auto relative h-full max-w-7xl">
        {featured.map((icon, index) => (
          <FloatingClusterNode
            key={icon.slug}
            icon={icon}
            spec={CLUSTER_NODES[index]}
            index={index}
            smoothX={smoothX}
            smoothY={smoothY}
            interactive={interactive}
            onInspect={openInspector}
          />
        ))}
      </div>
    </div>
  );
}
