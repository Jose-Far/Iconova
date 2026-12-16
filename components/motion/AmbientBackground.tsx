"use client";

const PARTICLES = [
  { top: "14%", left: "12%", size: 4, delay: "0s", color: "bg-cyan-400/35" },
  { top: "24%", left: "84%", size: 5, delay: "1.4s", color: "bg-violet-400/35" },
  { top: "48%", left: "18%", size: 3, delay: "2.3s", color: "bg-indigo-400/30" },
  { top: "62%", left: "76%", size: 4, delay: "0.8s", color: "bg-fuchsia-400/30" },
  { top: "78%", left: "28%", size: 3, delay: "3.1s", color: "bg-sky-400/30" },
  { top: "36%", left: "62%", size: 3, delay: "1.9s", color: "bg-violet-300/30" },
] as const;

export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Subtle top studio light ray */}
      <div className="absolute inset-x-0 -top-48 mx-auto h-[520px] max-w-5xl rounded-full bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.14),rgba(56,189,248,0.07)_45%,transparent_72%)] blur-3xl dark:bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.22),rgba(56,189,248,0.10)_45%,transparent_72%)] animate-aurora-slow" />

      {/* Secondary lower ambient mesh */}
      <div className="absolute -right-40 top-1/3 h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.09),rgba(168,85,247,0.06)_50%,transparent_75%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(56,189,248,0.14),rgba(168,85,247,0.08)_50%,transparent_75%)]" />
      <div className="absolute -left-40 bottom-10 h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.08),transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(139,92,246,0.14),transparent_70%)]" />

      {/* Dynamic cursor light is rendered by the premium cursor engine. */}

      {/* Subtle architectural noise film */}
      <div className="bg-noise-grain absolute inset-0 opacity-[0.028] mix-blend-overlay dark:opacity-[0.045]" />

      {/* Lightweight GPU floating particles */}
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          style={{
            top: p.top,
            left: p.left,
            width: p.size,
            height: p.size,
            animationDelay: p.delay,
          }}
          className={`animate-particle-float absolute hidden rounded-full blur-[0.5px] md:block ${p.color}`}
        />
      ))}
    </div>
  );
}
