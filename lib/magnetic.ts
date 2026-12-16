/**
 * ICONOVA Premium Cursor — magnetic interaction helpers.
 *
 * Shared by UI components (Micro magnetic pull + spotlight coordinates) and by
 * the cursor engine (which pulls the cursor toward the same element centre).
 */

import {
  EASES,
  ensureGsapPlugins,
  getMotionCapabilities,
  gsap,
} from "./motion/gsap-config";

export interface MagneticPhysicsOptions {
  /** 0 – 1, how far the element follows the pointer. */
  strength?: number;
  /** Scale applied while hovered. */
  scale?: number;
  /** Whether to update the spotlight coordinates. */
  glow?: boolean;
}

export interface MagneticPull {
  x: number;
  y: number;
  activated: boolean;
}

/**
 * Computes the cursor's magnetically-attracted position for an element.
 * Kept allocation-free at the hot path.
 */
export function computeMagneticPull(
  element: HTMLElement,
  pointerX: number,
  pointerY: number,
  strength: number,
  rect: DOMRect = element.getBoundingClientRect(),
): MagneticPull {
  const pad = 26;
  const inside =
    pointerX >= rect.left - pad &&
    pointerX <= rect.right + pad &&
    pointerY >= rect.top - pad &&
    pointerY <= rect.bottom + pad;

  if (!inside) {
    return { x: pointerX, y: pointerY, activated: false };
  }

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const distance = Math.hypot(pointerX - centerX, pointerY - centerY);
  const radius = Math.max(rect.width, rect.height) * 0.72 + 44;
  const proximity = 1 - Math.min(1, distance / radius);
  const pull = strength * proximity;

  return {
    x: pointerX + (centerX - pointerX) * pull,
    y: pointerY + (centerY - pointerY) * pull,
    activated: true,
  };
}

/**
 * Attaches the measured, GSAP-driven magnetic pull to an element.
 * Returns a cleanup function.
 */
export function attachMagneticPhysics(
  element: HTMLElement,
  options: MagneticPhysicsOptions = {},
): () => void {
  const { reducedMotion, finePointer } = getMotionCapabilities();
  if (reducedMotion || !finePointer) {
    return () => {};
  }

  ensureGsapPlugins();

  const strength = options.strength ?? 0.26;
  const hoverScale = options.scale ?? 1.03;
  const glow = options.glow !== false;

  const moveX = gsap.quickTo(element, "x", {
    duration: 0.45,
    ease: EASES.expoOut,
  });
  const moveY = gsap.quickTo(element, "y", {
    duration: 0.45,
    ease: EASES.expoOut,
  });

  const handleMove = (event: PointerEvent) => {
    const rect = element.getBoundingClientRect();
    const relX = event.clientX - (rect.left + rect.width / 2);
    const relY = event.clientY - (rect.top + rect.height / 2);

    moveX(relX * strength);
    moveY(relY * strength);

    if (glow) {
      const pctX = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
      const pctY = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
      element.style.setProperty("--mx", `${pctX.toFixed(1)}%`);
      element.style.setProperty("--my", `${pctY.toFixed(1)}%`);
    }
  };

  const handleEnter = () => {
    element.dataset.magnetic = "true";
    gsap.to(element, {
      scale: hoverScale,
      duration: 0.35,
      ease: EASES.quartOut,
      overwrite: "auto",
    });
  };

  const handleLeave = () => {
    delete element.dataset.magnetic;
    moveX(0);
    moveY(0);
    gsap.to(element, {
      scale: 1,
      duration: 0.62,
      ease: EASES.elasticSubtle,
      overwrite: "auto",
    });
  };

  element.addEventListener("pointermove", handleMove);
  element.addEventListener("pointerenter", handleEnter);
  element.addEventListener("pointerleave", handleLeave);

  return () => {
    element.removeEventListener("pointermove", handleMove);
    element.removeEventListener("pointerenter", handleEnter);
    element.removeEventListener("pointerleave", handleLeave);
    delete element.dataset.magnetic;
    gsap.set(element, { clearProps: "x,y,scale" });
  };
}
