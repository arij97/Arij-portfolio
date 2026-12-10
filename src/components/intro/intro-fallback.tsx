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
          "radial-gradient(ellipse 60% 45% at 50% 52%, rgb(110 0 24 / 0.9), rgb(18 0 16) 70%), #120010",
      }}
    >
      {/* The doorway (wide and low; taller on phones), rounded, with its glow */}
      <div
        className="absolute rounded-[38%] top-1/2 left-1/2 h-[30svh] w-[48vw] -translate-x-1/2 -translate-y-1/2 sm:h-[24svh] sm:w-[min(72svh,60vw)]"
        style={{
          background: "#f0101a",
          boxShadow: "0 0 60px 20px rgb(240 16 26 / 0.7), 0 0 220px 90px rgb(160 0 30 / 0.45)",
        }}
      />
      {/* Light pooling on the floor */}
      <div
        className="absolute top-1/2 left-1/2 h-1/2 w-[80vw] -translate-x-1/2"
        style={{ background: "radial-gradient(ellipse 50% 40% at 50% 0%, rgb(200 0 30 / 0.35), transparent)" }}
      />
      {/* The figure at the threshold */}
      <div className="absolute bottom-[35svh] left-1/2 h-[7svh] -translate-x-1/2 text-[#0b0007] opacity-60 blur-[2px] sm:bottom-[38svh] sm:h-[7svh]">
        <Figure walking={false} className="h-full w-auto" />
      </div>
    </div>
  );
}
