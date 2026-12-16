/**
 * ICONOVA Premium Cursor — GSAP physics engine.
 *
 * Owns one GSAP ticker subscription and writes directly to GPU-friendly
 * transforms with quickSetters. No React state is involved while the pointer
 * moves: the engine keeps every layer at 60 FPS on its own.
 */

import { gsap } from "@/lib/motion/gsap-config";
import { computeMagneticPull } from "./magnetic";
import { CursorParticleSystem } from "./particle-system";
import {
  CURSOR_MODE_SPECS,
  CURSOR_THEMES,
  DEFAULT_CURSOR_THEME,
  hexToRgbTuple,
  resolveCursorTarget,
  type CursorMode,
  type CursorThemeName,
} from "./cursor-states";

const DEFAULT_ACCENT: [number, number, number] = [167, 139, 250];
const DEFAULT_SECONDARY: [number, number, number] = [56, 189, 248];

export interface CursorEngineElements {
  root: HTMLDivElement;
  dot: HTMLDivElement;
  ring: HTMLDivElement;
  label: HTMLDivElement;
  aura: HTMLDivElement;
  auraCore: HTMLDivElement;
  ambient: HTMLDivElement;
  orbit: HTMLDivElement;
  canvas: HTMLCanvasElement;
  feedback: HTMLDivElement;
}

export interface CursorEngineOptions {
  elements: CursorEngineElements;
  onModeChange?: (mode: CursorMode) => void;
  onThemeChange?: (theme: CursorThemeName) => void;
  onVisibilityChange?: (visible: boolean) => void;
}

interface Vec2 {
  x: number;
  y: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerpFactor(factor: number, dt: number): number {
  return 1 - Math.pow(1 - factor, dt);
}

export class CursorEngine {
  private elements: CursorEngineElements;
  private options: CursorEngineOptions;
  private particles: CursorParticleSystem;

  private pointer: Vec2 = { x: 0, y: 0 };
  private lastPointer: Vec2 = { x: 0, y: 0 };
  private pointerSpeed = 0;
  private dot: Vec2 = { x: 0, y: 0 };
  private ring: Vec2 & { vx: number; vy: number } = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  };
  private aura: Vec2 = { x: 0, y: 0 };
  private auraCore: Vec2 = { x: 0, y: 0 };

  private mode: CursorMode = "default";
  private activeElement: HTMLElement | null = null;

  private visible = false;
  private hasSnapped = false;
  private press = 1;
  private pressTarget = 1;
  private flash = 0;
  private frame = 0;
  private particleFrame = 0;

  private auraScaleCache = -1;
  private auraOpacityCache = -1;
  private auraCoreScaleCache = -1;

  private lastScrollY = 0;
  private scrollVelocity = 0;

  private themeName: CursorThemeName = DEFAULT_CURSOR_THEME;
  private themeTween: gsap.core.Tween | null = null;
  private themeChannels = {
    r: DEFAULT_ACCENT[0],
    g: DEFAULT_ACCENT[1],
    b: DEFAULT_ACCENT[2],
    sr: DEFAULT_SECONDARY[0],
    sg: DEFAULT_SECONDARY[1],
    sb: DEFAULT_SECONDARY[2],
  };

  private cardEmit = 0;
  private lastClickAt = 0;
  private lastPointerTarget: EventTarget | null = null;

  private magneticRect: DOMRect | null = null;
  private magneticRectFrame = -100;

  private dragging = false;
  private orbitRotation = 0;
  private dragPrevious: Vec2 = { x: 0, y: 0 };

  private setDotX: (value: number) => void;
  private setDotY: (value: number) => void;
  private setDotScale: (value: number) => void;
  private setRingX: (value: number) => void;
  private setRingY: (value: number) => void;
  private setRingScaleX: (value: number) => void;
  private setRingScaleY: (value: number) => void;
  private setRingRotation: (value: number) => void;
  private setLabelX: (value: number) => void;
  private setLabelY: (value: number) => void;
  private setAuraX: (value: number) => void;
  private setAuraY: (value: number) => void;
  private setAuraScale: (value: number) => void;
  private setAuraOpacity: (value: number) => void;
  private setAuraCoreX: (value: number) => void;
  private setAuraCoreY: (value: number) => void;
  private setAuraCoreScale: (value: number) => void;
  private setAmbientX: (value: number) => void;
  private setAmbientY: (value: number) => void;
  private setOrbitRotation: (value: number) => void;

  constructor(options: CursorEngineOptions) {
    this.options = options;
    this.elements = options.elements;

    const { root, dot, ring, label, aura, auraCore, ambient, orbit, canvas } =
      this.elements;

    this.particles = new CursorParticleSystem(canvas);

    gsap.set([dot, ring, label, aura, auraCore, ambient], {
      xPercent: -50,
      yPercent: -50,
      force3D: true,
      transformOrigin: "50% 50%",
    });
    gsap.set(orbit, { transformOrigin: "50% 50%", force3D: true });

    this.setDotX = gsap.quickSetter(dot, "x", "px") as (value: number) => void;
    this.setDotY = gsap.quickSetter(dot, "y", "px") as (value: number) => void;
    this.setDotScale = gsap.quickSetter(dot, "scale") as (value: number) => void;
    this.setRingX = gsap.quickSetter(ring, "x", "px") as (value: number) => void;
    this.setRingY = gsap.quickSetter(ring, "y", "px") as (value: number) => void;
    this.setRingScaleX = gsap.quickSetter(ring, "scaleX") as (value: number) => void;
    this.setRingScaleY = gsap.quickSetter(ring, "scaleY") as (value: number) => void;
    this.setRingRotation = gsap.quickSetter(ring, "rotation", "deg") as (value: number) => void;
    this.setLabelX = gsap.quickSetter(label, "x", "px") as (value: number) => void;
    this.setLabelY = gsap.quickSetter(label, "y", "px") as (value: number) => void;
    this.setAuraX = gsap.quickSetter(aura, "x", "px") as (value: number) => void;
    this.setAuraY = gsap.quickSetter(aura, "y", "px") as (value: number) => void;
    this.setAuraScale = gsap.quickSetter(aura, "scale") as (value: number) => void;
    this.setAuraOpacity = gsap.quickSetter(aura, "opacity") as (value: number) => void;
    this.setAuraCoreX = gsap.quickSetter(auraCore, "x", "px") as (value: number) => void;
    this.setAuraCoreY = gsap.quickSetter(auraCore, "y", "px") as (value: number) => void;
    this.setAuraCoreScale = gsap.quickSetter(auraCore, "scale") as (value: number) => void;
    this.setAmbientX = gsap.quickSetter(ambient, "x", "px") as (value: number) => void;
    this.setAmbientY = gsap.quickSetter(ambient, "y", "px") as (value: number) => void;
    this.setOrbitRotation = gsap.quickSetter(orbit, "rotation", "deg") as (value: number) => void;

    this.applyTheme(DEFAULT_CURSOR_THEME, true);
    this.applyMode("default", null, null, true);

    root.dataset.visible = "false";
    root.dataset.pressed = "false";
    root.dataset.dragging = "false";

    this.bindEvents();
    this.lastScrollY = window.scrollY;
    gsap.ticker.add(this.tick);
  }

  private bindEvents(): void {
    window.addEventListener("pointermove", this.handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerdown", this.handlePointerDown, {
      passive: true,
    });
    window.addEventListener("pointerup", this.handlePointerUp, {
      passive: true,
    });
    window.addEventListener("resize", this.handleResize, { passive: true });
    window.addEventListener("blur", this.handleWindowBlur);
    document.addEventListener("mouseleave", this.handleDocumentLeave);
  }

  private unbindEvents(): void {
    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("pointerdown", this.handlePointerDown);
    window.removeEventListener("pointerup", this.handlePointerUp);
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("blur", this.handleWindowBlur);
    document.removeEventListener("mouseleave", this.handleDocumentLeave);
  }

  private handleResize = (): void => {
    this.particles.resize();
  };

  private handleWindowBlur = (): void => {
    this.setVisible(false);
  };

  private handleDocumentLeave = (): void => {
    this.setVisible(false);
  };

  private handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;

    this.pointer.x = event.clientX;
    this.pointer.y = event.clientY;

    // Snap the whole stack when the pointer first appears (or re-enters the
    // window) so the layers never glide across the screen from a stale spot.
    if (!this.hasSnapped || !this.visible) {
      this.hasSnapped = true;
      this.dot.x = this.pointer.x;
      this.dot.y = this.pointer.y;
      this.ring.x = this.pointer.x;
      this.ring.y = this.pointer.y;
      this.ring.vx = 0;
      this.ring.vy = 0;
      this.aura.x = this.pointer.x;
      this.aura.y = this.pointer.y;
      this.auraCore.x = this.pointer.x;
      this.auraCore.y = this.pointer.y;
      this.lastPointer.x = this.pointer.x;
      this.lastPointer.y = this.pointer.y;
      this.pointerSpeed = 0;
      this.lastScrollY = window.scrollY;
      this.scrollVelocity = 0;
    }

    if (!this.visible) this.setVisible(true);

    // Dragging an orbit surface adds tactile rotation to the reticle.
    if (this.dragging) {
      const dx = event.clientX - this.dragPrevious.x;
      const dy = event.clientY - this.dragPrevious.y;
      this.orbitRotation += dx * 0.55 + dy * 0.2;
      this.dragPrevious.x = event.clientX;
      this.dragPrevious.y = event.clientY;
    }

    if (event.target !== this.lastPointerTarget) {
      this.lastPointerTarget = event.target;
      const context = resolveCursorTarget(event.target);
      this.applyMode(
        context.mode,
        context.element,
        context.theme,
        false,
        context.label,
      );
    }
  };

  private handlePointerDown = (event: PointerEvent): void => {
    if (event.pointerType === "touch" || !this.visible) return;

    this.pressTarget = 0.82;
    this.elements.root.dataset.pressed = "true";

    if (this.mode === "viewer") {
      this.dragging = true;
      this.elements.root.dataset.dragging = "true";
      this.dragPrevious.x = event.clientX;
      this.dragPrevious.y = event.clientY;
    }
  };

  private handlePointerUp = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    if (!this.visible) return;

    this.pressTarget = 1;
    this.elements.root.dataset.pressed = "false";
    this.dragging = false;
    this.elements.root.dataset.dragging = "false";

    const now = performance.now();
    const isDouble = now - this.lastClickAt < 280;
    this.lastClickAt = now;

    this.emitClickFeedback(isDouble);
  };

  private applyMode(
    mode: CursorMode,
    element: HTMLElement | null,
    theme: CursorThemeName | null,
    instant: boolean,
    labelOverride?: string | null,
  ): void {
    const changed = mode !== this.mode;
    this.mode = mode;
    this.activeElement = element;
    this.magneticRect = null;
    this.magneticRectFrame = -100;

    if (theme && theme !== this.themeName) {
      this.applyTheme(theme, false);
    }

    if (changed || instant) {
      const spec = CURSOR_MODE_SPECS[mode];
      const label = labelOverride ?? spec.label;

      this.elements.root.dataset.mode = mode;
      this.elements.root.dataset.hasLabel = label.length > 0 ? "true" : "false";
      this.elements.label.textContent = label;

      gsap.to(this.elements.ring, {
        width: spec.width,
        height: spec.height,
        borderRadius: spec.radius,
        duration: instant ? 0 : 0.46,
        ease: "expo.out",
        overwrite: "auto",
      });

      if (mode === "card") {
        this.particles.burst("card", this.pointer.x, this.pointer.y);
        this.particles.setFragment(
          element?.dataset.cursorFragment?.trim() || null,
        );
      } else {
        this.particles.setFragment(null);
      }

      this.options.onModeChange?.(mode);
    } else if (element) {
      // Same mode, different target — update the fragment source so each card
      // emits its own icon fragments.
      if (mode === "card") {
        this.particles.setFragment(
          element.dataset.cursorFragment?.trim() || null,
        );
      }
      if (labelOverride !== undefined) {
        const label = labelOverride ?? CURSOR_MODE_SPECS[mode].label;
        this.elements.label.textContent = label;
        this.elements.root.dataset.hasLabel =
          label.length > 0 ? "true" : "false";
      }
    }
  }

  private applyTheme(themeName: CursorThemeName, instant: boolean): void {
    this.themeName = themeName;
    const theme = CURSOR_THEMES[themeName] ?? CURSOR_THEMES.violet;
    const [r, g, b] = hexToRgbTuple(theme.accent);
    const [sr, sg, sb] = hexToRgbTuple(theme.secondary);

    this.themeTween?.kill();
    this.elements.root.dataset.cursorTheme = themeName;
    this.particles.setTheme([r, g, b], [sr, sg, sb]);

    if (instant) {
      this.themeChannels = { r, g, b, sr, sg, sb };
      this.applyThemeVars();
    } else {
      this.themeTween = gsap.to(this.themeChannels, {
        r,
        g,
        b,
        sr,
        sg,
        sb,
        duration: 0.55,
        ease: "power2.out",
        overwrite: true,
        onUpdate: () => this.applyThemeVars(),
      });
    }

    this.options.onThemeChange?.(themeName);
  }

  private applyThemeVars(): void {
    const style = document.documentElement.style;
    const { r, g, b, sr, sg, sb } = this.themeChannels;

    style.setProperty("--cursor-accent-rgb", `${r | 0}, ${g | 0}, ${b | 0}`);
    style.setProperty("--cursor-accent-2-rgb", `${sr | 0}, ${sg | 0}, ${sb | 0}`);
    style.setProperty("--cursor-glow-rgb", `${r | 0}, ${g | 0}, ${b | 0}`);
  }

  private setVisible(next: boolean): void {
    if (this.visible === next) return;
    this.visible = next;
    this.elements.root.dataset.visible = String(next);
    this.options.onVisibilityChange?.(next);

    if (next) {
      document.documentElement.classList.add("iconova-cursor-active");
    } else {
      this.particles.reset();
    }
  }

  private emitClickFeedback(isDouble: boolean): void {
    const { x, y } = this.pointer;

    if (isDouble) {
      this.particles.burst("double", x, y);
      this.flash = 1;
      this.createPulse("double", x, y, 0, 3.8);
      this.createPulse("default", x, y, 0.11, 2.4);
      return;
    }

    switch (this.mode) {
      case "download":
        this.particles.burst("download", x, y);
        this.flash = 1;
        this.createPulse("download", x, y, 0, 2.9);
        break;
      case "card":
        this.particles.burst("card", x, y);
        this.flash = 0.75;
        this.createPulse("card", x, y, 0, 2.5);
        break;
      case "viewer":
        this.createPulse("viewer", x, y, 0, 2.2);
        break;
      case "search":
      case "button":
      case "external":
        this.particles.burst("click", x, y);
        this.flash = 0.55;
        this.createPulse("default", x, y, 0, 2.1);
        break;
      default:
        this.particles.burst("click", x, y);
        this.flash = 0.4;
        this.createPulse("default", x, y, 0, 1.8);
        break;
    }
  }

  private createPulse(
    variant: "default" | "card" | "download" | "viewer" | "double",
    x: number,
    y: number,
    delay: number,
    scale: number,
  ): void {
    const pulse = document.createElement("span");
    pulse.className = "pc-pulse";
    pulse.dataset.variant = variant;
    pulse.style.left = `${x}px`;
    pulse.style.top = `${y}px`;
    this.elements.feedback.appendChild(pulse);

    gsap.fromTo(
      pulse,
      { scale: 0.25, opacity: variant === "download" ? 0.85 : 0.55 },
      {
        scale,
        opacity: 0,
        duration: variant === "download" ? 0.85 : 0.72,
        delay,
        ease: "expo.out",
        onComplete: () => pulse.remove(),
      },
    );
  }

  private tick = (time: number, deltaTime: number): void => {
    const dt = clamp(deltaTime / 16.667, 0.2, 2);
    const spec = CURSOR_MODE_SPECS[this.mode];
    this.frame += 1;

    // Smoothed scroll velocity -> premium expansion / directional stretch.
    const scrollY = window.scrollY;
    const scrollDelta = scrollY - this.lastScrollY;
    this.lastScrollY = scrollY;
    this.scrollVelocity +=
      (scrollDelta - this.scrollVelocity) * lerpFactor(0.22, dt);
    if (Math.abs(this.scrollVelocity) < 0.04) this.scrollVelocity = 0;
    const scrollBoost = Math.min(Math.abs(this.scrollVelocity) * 0.0035, 0.14);

    // Track how fast the physical pointer is moving. Magnetism should only
    // bend the cursor while the user is slowing down to hover, never while
    // they are sweeping across the page (that reads as sticky input lag).
    const pointerDx = this.pointer.x - this.lastPointer.x;
    const pointerDy = this.pointer.y - this.lastPointer.y;
    this.lastPointer.x = this.pointer.x;
    this.lastPointer.y = this.pointer.y;
    this.pointerSpeed +=
      (Math.hypot(pointerDx, pointerDy) - this.pointerSpeed) *
      lerpFactor(0.4, dt);

    // Magnetic target -------------------------------------------------------
    let targetX = this.pointer.x;
    let targetY = this.pointer.y;

    if (
      spec.magnetic &&
      this.activeElement &&
      this.activeElement.isConnected &&
      this.activeElement.dataset.magnetic !== "false"
    ) {
      // Cache the target rect for a few frames so the hot loop performs at
      // most one layout read per ~130 ms instead of forcing a reflow each tick.
      if (!this.magneticRect || this.frame - this.magneticRectFrame > 8) {
        this.magneticRect = this.activeElement.getBoundingClientRect();
        this.magneticRectFrame = this.frame;
      }
      const pull = computeMagneticPull(
        this.activeElement,
        this.pointer.x,
        this.pointer.y,
        spec.magneticStrength,
        this.magneticRect,
      );
      const magneticWeight = clamp((18 - this.pointerSpeed) / 12, 0, 1);
      if (pull.activated && magneticWeight > 0.02) {
        targetX = this.pointer.x + (pull.x - this.pointer.x) * magneticWeight;
        targetY = this.pointer.y + (pull.y - this.pointer.y) * magneticWeight;
      }
    }

    // Layer 1: ultra-precise dot -------------------------------------------
    const dotEase = lerpFactor(0.9, dt);
    this.dot.x += (targetX - this.dot.x) * dotEase;
    this.dot.y += (targetY - this.dot.y) * dotEase;

    // Layer 2: trailing ring with spring physics & inertia -----------------
    // Tuned for an immediate response (~4 frames to 90 %) with a whisper of
    // spring overshoot. Previously this was far softer and read as input lag.
    this.ring.vx += (targetX - this.ring.x) * 0.63 * dt;
    this.ring.vy += (targetY - this.ring.y) * 0.63 * dt;
    const ringFriction = Math.pow(0.39, dt);
    this.ring.vx *= ringFriction;
    this.ring.vy *= ringFriction;
    this.ring.x += this.ring.vx * dt;
    this.ring.y += this.ring.vy * dt;

    const speed = Math.hypot(this.ring.vx, this.ring.vy);

    // Layer 3: aura layers -------------------------------------------------
    const auraEase = lerpFactor(0.16, dt);
    this.aura.x += (this.pointer.x - this.aura.x) * auraEase;
    this.aura.y += (this.pointer.y - this.aura.y) * auraEase;

    const coreEase = lerpFactor(0.34, dt);
    this.auraCore.x += (this.ring.x - this.auraCore.x) * coreEase;
    this.auraCore.y += (this.ring.y - this.auraCore.y) * coreEase;

    // Press / click / idle breathing --------------------------------------
    this.press += (this.pressTarget - this.press) * lerpFactor(0.32, dt);
    this.flash *= Math.pow(0.88, dt);

    const idleBreath =
      speed < 0.5
        ? 1 + Math.sin(time * 0.002) * (this.mode === "default" ? 0.055 : 0.025)
        : 1;
    const breath = idleBreath + this.flash * 0.04;

    // Layer 4: depth & velocity-driven deformation ------------------------
    // Coefficients are normalised against the faster spring below; the raw
    // velocity is ~4-5x higher than the old soft spring, so the scale factors
    // were reduced by the same order to keep the elongation subtle.
    const stretch = Math.min(speed * 0.0016, 0.26);
    const isRound = this.mode === "default" || this.mode === "viewer";
    const deformation = isRound ? 1 : 0.16;

    const scaleX =
      (1 + (stretch * 0.92 + scrollBoost * 0.4) * deformation) *
      (1 + Math.min(speed * 0.0006, 0.14) * deformation) *
      breath *
      this.press;

    const scaleY =
      (1 + (-stretch * 0.34 + scrollBoost * 1.25) * deformation) *
      (1 + Math.min(speed * 0.0006, 0.14) * deformation) *
      breath *
      this.press;

    const movementAngle =
      speed > 0.8 ? (Math.atan2(this.ring.vy, this.ring.vx) * 180) / Math.PI : 0;

    // Orbit reticle spin — idle drift + tactile drag rotation.
    if (this.mode === "viewer" && !this.dragging) {
      this.orbitRotation += 0.16 * dt;
    }

    if (this.visible) {
      this.setDotX(this.dot.x);
      this.setDotY(this.dot.y);
      this.setDotScale(
        (1 + Math.min(speed * 0.0012, 0.3)) * (this.press < 1 ? 0.85 : 1),
      );

      this.setRingX(this.ring.x);
      this.setRingY(this.ring.y);
      this.setRingScaleX(scaleX);
      this.setRingScaleY(scaleY);
      this.setRingRotation(isRound ? movementAngle : 0);

      this.setLabelX(this.ring.x);
      this.setLabelY(this.ring.y);

      this.setAuraX(this.aura.x);
      this.setAuraY(this.aura.y);
      const auraScale =
        (1 + Math.min(speed * 0.001, 0.3)) *
        (1 + (idleBreath - 1) * 2) *
        (1 + scrollBoost * 0.6) *
        this.press;
      // Quantize the scale/opacity writes: filtered glow layers are expensive
      // to repaint, so skip sub-perceptual updates entirely.
      if (Math.abs(auraScale - this.auraScaleCache) > 0.004) {
        this.setAuraScale(auraScale);
        this.auraScaleCache = auraScale;
      }
      const auraOpacity = 0.52 + Math.min(speed * 0.0017, 0.22);
      if (Math.abs(auraOpacity - this.auraOpacityCache) > 0.01) {
        this.setAuraOpacity(auraOpacity);
        this.auraOpacityCache = auraOpacity;
      }

      this.setAuraCoreX(this.auraCore.x);
      this.setAuraCoreY(this.auraCore.y);
      const coreScale = (1 + Math.min(speed * 0.0017, 0.42)) * this.press;
      if (Math.abs(coreScale - this.auraCoreScaleCache) > 0.005) {
        this.setAuraCoreScale(coreScale);
        this.auraCoreScaleCache = coreScale;
      }

      this.setAmbientX(this.aura.x);
      this.setAmbientY(this.aura.y);
      this.setOrbitRotation(this.orbitRotation);

      // Particles + trail --------------------------------------------------
      // The canvas is the heaviest layer, so it renders at half rate (30 fps @
      // 60 Hz). The dot, ring and label still update every frame, which is what
      // the eye tracks; the trail simply gains a slightly longer exposure.
      this.particleFrame += 1;
      if (this.particleFrame % 2 === 0) {
        this.particles.tick({
          x: this.ring.x,
          y: this.ring.y,
          vx: this.ring.vx,
          vy: this.ring.vy,
          speed,
          dt: dt * 2,
          time,
          visible: this.visible,
          mode: this.mode,
        });
      }

      if (this.mode === "card" && speed > 0.45) {
        this.cardEmit += dt * 16.667;
        const interval = 82 / Math.max(0.2, spec.particleWeight);
        if (this.cardEmit >= interval) {
          this.cardEmit = 0;
          this.particles.spawn("auto", this.ring.x, this.ring.y);
        }
      } else {
        this.cardEmit = 0;
      }
    }
  };

  destroy(): void {
    gsap.ticker.remove(this.tick);
    this.unbindEvents();

    this.themeTween?.kill();
    this.themeTween = null;

    this.particles.destroy();

    this.elements.feedback.replaceChildren();
    this.elements.root.dataset.visible = "false";
    this.elements.root.dataset.pressed = "false";
    this.elements.root.dataset.dragging = "false";
    this.elements.root.dataset.hasLabel = "false";

    document.documentElement.classList.remove("iconova-cursor-active");
  }
}
