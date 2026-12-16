/**
 * ICONOVA Premium Cursor — canvas particle & trail renderer.
 *
 * A single requestAnimationFrame-driven canvas (driven by the GSAP ticker in
 * the cursor engine) renders both the elegant trail and the pooled particle
 * effects. Nothing here touches React state or the DOM.
 */

import type { CursorMode } from "./cursor-states";

export type ParticleKind = "dot" | "spark" | "diamond" | "fragment" | "auto";

export type ParticleBurst =
  | "card"
  | "download"
  | "click"
  | "double"
  | "trail";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
  vr: number;
  alpha: number;
  kind: Exclude<ParticleKind, "auto">;
  color: [number, number, number];
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface ParticleFrameState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  dt: number;
  time: number;
  visible: boolean;
  mode: CursorMode;
}

const MAX_TRAIL_POINTS = 18;
const TAIL_LIFE = 15;

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export class CursorParticleSystem {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private width = 0;
  private height = 0;
  private dpr = 1;

  private particles: Particle[] = [];
  private trail: TrailPoint[] = [];
  private trailAccumulator = 0;
  private dirty = false;

  private maxParticles = 44;
  private accent: [number, number, number] = [139, 92, 246];
  private secondary: [number, number, number] = [56, 189, 248];

  private fragmentUrl: string | null = null;
  private fragmentImages = new Map<string, HTMLImageElement>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true });

    const cores =
      typeof navigator !== "undefined" && typeof navigator.hardwareConcurrency === "number"
        ? navigator.hardwareConcurrency
        : 8;
    this.maxParticles = cores <= 4 ? 26 : 46;

    this.resize();
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.dpr = dpr;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.dirty = true;
  }

  setTheme(
    accent: [number, number, number],
    secondary: [number, number, number],
  ): void {
    this.accent = accent;
    this.secondary = secondary;
  }

  /**
   * Point the particle system at the currently hovered icon preview. The image
   * is loaded once and reused, so icon fragments feel native to the card.
   */
  setFragment(url: string | null): void {
    this.fragmentUrl = url;
    if (!url || this.fragmentImages.has(url)) return;

    const img = new Image();
    img.decoding = "async";
    img.src = url;
    img.onload = () => {
      this.fragmentImages.set(url, img);
    };
    img.onerror = () => {
      this.fragmentImages.delete(url);
    };
  }

  private colorFor(): [number, number, number] {
    return Math.random() > 0.42 ? this.accent : this.secondary;
  }

  private spawnOne(
    kind: Exclude<ParticleKind, "auto">,
    x: number,
    y: number,
    direction?: { angle: number; speed: number },
  ): void {
    if (this.particles.length >= this.maxParticles) {
      this.particles.shift();
    }

    const angle = direction?.angle ?? Math.random() * Math.PI * 2;
    const baseSpeed = direction?.speed ?? 1;

    let particle: Particle;

    switch (kind) {
      case "spark": {
        const speed = baseSpeed * randomBetween(1.1, 2.9);
        particle = {
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.2,
          size: randomBetween(0.9, 2.1),
          life: 0,
          maxLife: randomBetween(18, 30),
          rot: angle,
          vr: randomBetween(-0.05, 0.05),
          alpha: 0.85,
          kind,
          color: this.colorFor(),
        };
        break;
      }
      case "diamond": {
        const speed = baseSpeed * randomBetween(0.5, 1.9);
        particle = {
          x: x + randomBetween(-8, 8),
          y: y + randomBetween(-8, 8),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.18,
          size: randomBetween(2.4, 5),
          life: 0,
          maxLife: randomBetween(28, 48),
          rot: Math.random() * Math.PI,
          vr: randomBetween(-0.07, 0.07),
          alpha: 0.9,
          kind,
          color: this.colorFor(),
        };
        break;
      }
      case "fragment": {
        const image = this.fragmentUrl
          ? this.fragmentImages.get(this.fragmentUrl)
          : null;
        if (!image) {
          this.spawnOne("dot", x, y, direction);
          return;
        }
        const speed = baseSpeed * randomBetween(0.3, 1.25);
        particle = {
          x: x + randomBetween(-14, 14),
          y: y + randomBetween(-14, 14),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.32,
          size: randomBetween(7, 13),
          life: 0,
          maxLife: randomBetween(38, 58),
          rot: randomBetween(-0.5, 0.5),
          vr: randomBetween(-0.025, 0.025),
          alpha: 0.62,
          kind,
          color: this.colorFor(),
        };
        break;
      }
      case "dot":
      default: {
        const speed = baseSpeed * randomBetween(0.35, 1.35);
        particle = {
          x: x + randomBetween(-6, 6),
          y: y + randomBetween(-6, 6),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.28,
          size: randomBetween(1.2, 2.7),
          life: 0,
          maxLife: randomBetween(26, 44),
          rot: 0,
          vr: 0,
          alpha: 0.82,
          kind: "dot",
          color: this.colorFor(),
        };
        break;
      }
    }

    this.particles.push(particle);
  }

  spawn(kind: ParticleKind, x: number, y: number, count = 1): void {
    const resolved: Exclude<ParticleKind, "auto"> =
      kind === "auto" ? pick(["dot", "spark", "diamond"] as const) : kind;

    for (let index = 0; index < count; index += 1) {
      this.spawnOne(resolved, x, y);
    }
  }

  burst(kind: ParticleBurst, x: number, y: number): void {
    const recipes: Record<
      ParticleBurst,
      Array<{ kind: Exclude<ParticleKind, "auto">; count: number }>
    > = {
      card: [
        { kind: "dot", count: 5 },
        { kind: "spark", count: 4 },
        { kind: "fragment", count: 3 },
      ],
      download: [
        { kind: "spark", count: 12 },
        { kind: "diamond", count: 8 },
        { kind: "dot", count: 6 },
      ],
      click: [
        { kind: "spark", count: 5 },
        { kind: "dot", count: 3 },
      ],
      double: [
        { kind: "spark", count: 12 },
        { kind: "diamond", count: 6 },
        { kind: "dot", count: 6 },
      ],
      trail: [{ kind: "dot", count: 2 }],
    };

    for (const item of recipes[kind]) {
      for (let index = 0; index < item.count; index += 1) {
        this.spawnOne(item.kind, x, y);
      }
    }
  }

  private drawTrail(ctx: CanvasRenderingContext2D, speedStreak: number): void {
    if (this.trail.length < 2) return;

    ctx.save();
    ctx.globalCompositeOperation = this.isDark() ? "lighter" : "source-over";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const [r, g, b] = this.accent;

    // Soft wide pass then a precise bright pass -> premium light ribbon.
    for (let index = 1; index < this.trail.length; index += 1) {
      const from = this.trail[index - 1];
      const to = this.trail[index];
      const t = index / this.trail.length;
      const fade = 1 - to.life / to.maxLife;
      if (fade <= 0) continue;

      const alpha = fade * t * 0.16 * speedStreak;

      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * 0.55).toFixed(3)})`;
      ctx.lineWidth = 2.4 + t * 3.6;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 0.8 + t * 1.4;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, dt: number): void {
    for (let index = this.particles.length - 1; index >= 0; index -= 1) {
      const particle = this.particles[index];
      particle.life += dt;

      if (particle.life >= particle.maxLife) {
        this.particles.splice(index, 1);
        continue;
      }

      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      const friction = Math.pow(0.965, dt);
      particle.vx *= friction;
      particle.vy *= friction;
      particle.rot += particle.vr * dt;

      const fade = Math.max(0, 1 - particle.life / particle.maxLife);
      const alpha = Math.min(1, fade * 1.8) * particle.alpha;
      const [r, g, b] = particle.color;

      if (particle.kind === "fragment") {
        const image = this.fragmentUrl
          ? this.fragmentImages.get(this.fragmentUrl)
          : null;
        if (image) {
          ctx.save();
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = alpha;
          ctx.translate(particle.x, particle.y);
          ctx.rotate(particle.rot);
          ctx.drawImage(
            image,
            -particle.size / 2,
            -particle.size / 2,
            particle.size,
            particle.size,
          );
          ctx.restore();
          continue;
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha;

      if (particle.kind === "spark") {
        ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.lineWidth = Math.max(0.8, particle.size * 0.55);
        ctx.beginPath();
        ctx.moveTo(particle.x, particle.y);
        ctx.lineTo(
          particle.x - particle.vx * 3.2,
          particle.y - particle.vy * 3.2,
        );
        ctx.stroke();
      } else if (particle.kind === "diamond") {
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rot);
        ctx.fillRect(
          -particle.size / 2,
          -particle.size / 2,
          particle.size,
          particle.size,
        );
      } else {
        // Glow halo + bright core (cheaper than canvas shadowBlur).
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.22)`;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private isDark(): boolean {
    return document.documentElement.classList.contains("dark");
  }

  tick(state: ParticleFrameState): void {
    const ctx = this.ctx;
    if (!ctx) return;

    // Sample the elegant trail — only while the cursor is actually moving.
    if (state.visible && state.speed > 0.18) {
      this.trailAccumulator += state.dt;
      if (this.trailAccumulator >= 1) {
        this.trailAccumulator = 0;
        this.trail.push({
          x: state.x,
          y: state.y,
          life: 0,
          maxLife: TAIL_LIFE + Math.min(8, state.speed * 0.6),
        });
        if (this.trail.length > MAX_TRAIL_POINTS) {
          this.trail.shift();
        }
      }
    }

    for (let index = this.trail.length - 1; index >= 0; index -= 1) {
      this.trail[index].life += state.dt;
      if (this.trail[index].life >= this.trail[index].maxLife) {
        this.trail.splice(index, 1);
      }
    }

    const hasContent = this.particles.length > 0 || this.trail.length > 1;

    if (!state.visible || !hasContent) {
      if (this.dirty) {
        ctx.clearRect(0, 0, this.width, this.height);
        this.dirty = false;
      }
      return;
    }

    ctx.clearRect(0, 0, this.width, this.height);
    this.dirty = true;

    const speedStreak = Math.min(1.5, 0.35 + state.speed / 18);
    this.drawTrail(ctx, speedStreak);
    this.drawParticles(ctx, state.dt);
  }

  /** Clears transient effects when the pointer leaves the window. */
  reset(): void {
    this.particles = [];
    this.trail = [];
    this.trailAccumulator = 0;
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
    this.dirty = false;
  }

  destroy(): void {
    this.particles = [];
    this.trail = [];
    this.fragmentImages.clear();
    this.fragmentUrl = null;
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
    this.dirty = false;
  }
}
