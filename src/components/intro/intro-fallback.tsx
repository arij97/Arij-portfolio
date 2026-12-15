import { Figure } from "./corridor/figure";

/**
 * Still corridor, shown when WebGPU isn't available, reduced motion is on, or the scene fails:
 * the glowing red doorway at the end of a dark corridor, the figure standing at its threshold.
 */
export function IntroFallback() {
  return (
    <div
      data-testid="intro-fallback"
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 30% 25% at 50% 50%, rgb(60 20 40 / 0.8), rgb(5 0 4) 70%), #050004",
      }}
    >
      {/* The doorway (wide and low; taller on phones), rounded, with its glow */}
      <div
        className="absolute rounded-[38%] top-1/2 left-1/2 h-[16svh] w-[11svh] -translate-x-1/2 -translate-y-1/2 sm:h-[12svh] sm:w-[28svh]"
        style={{
          background: "#ff6b9d",
          boxShadow: "0 0 40px 12px rgb(255 107 157 / 0.6), 0 0 160px 60px rgb(150 30 90 / 0.35)",
        }}
      />
      {/* Light pooling on the floor */}
      <div
        className="absolute top-1/2 left-1/2 h-1/2 w-[80vw] -translate-x-1/2"
        style={{ background: "radial-gradient(ellipse 50% 40% at 50% 0%, rgb(255 107 157 / 0.18), transparent)" }}
      />
      {/* The figure at the threshold */}
      <div className="absolute bottom-[42svh] left-1/2 h-[3.5svh] -translate-x-1/2 text-[#0b0007] opacity-60 blur-[2px] sm:bottom-[44svh] sm:h-[3svh]">
        <Figure walking={false} className="h-full w-auto" />
      </div>
    </div>
  );
}
