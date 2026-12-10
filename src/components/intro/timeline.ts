// Timing for the intro, in seconds. See docs/superpowers/specs/2026-12-10-animated-intro-design.md.
//   0.0–0.6  outline fades in
//   0.6–2.0  light travels the three edges
//   2.0–2.6  floor glow and name fade in
//   2.6+     scroll hint fades in (over 0.4s)

export const INTRO_DURATION = 2.6;

const OUTLINE = [0, 0.6] as const;
const EDGES = [0.6, 2.0] as const;
const REVEAL = [2.0, 2.6] as const;
const HINT = [2.6, 3.0] as const;

export type IntroFrame = {
  /** 0..1 opacity of the dark-gray triangle outline */
  outline: number;
  /** 0..3: how many of the three edges are lit (fractional while the light travels) */
  edges: number;
  /** 0..1 opacity of the floor glow */
  floor: number;
  /** 0..1 opacity of the name block */
  name: number;
  /** 0..1 opacity of the "Scroll" hint */
  hint: number;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Linear 0..1 progress of t through [start, end]. */
const progress = (t: number, [start, end]: readonly [number, number]) =>
  clamp01((t - start) / (end - start));

/** Smoothstep ease: slow start and end, symmetrical, so the midpoint stays at 0.5. */
const ease = (x: number) => x * x * (3 - 2 * x);

export function introFrame(t: number): IntroFrame {
  return {
    outline: ease(progress(t, OUTLINE)),
    edges: 3 * progress(t, EDGES),
    floor: ease(progress(t, REVEAL)),
    name: ease(progress(t, REVEAL)),
    hint: ease(progress(t, HINT)),
  };
}

// ── Scroll handoff ─────────────────────────────────────────────────────────────
// As the visitor scrolls the first 80% of a screen, the scene shrinks toward the
// top-left and the site logo takes over.

/** Where the triangle sits in the scene layer, as fractions of its width/height. */
export const TRIANGLE_ORIGIN = { x: 0.5, y: 0.46 } as const;
/** Logo center, in px from the top-left of the viewport. */
export const LOGO_CENTER = 32;
const LOGO_SCALE = 0.15;
const HANDOFF_DISTANCE = 0.8; // of the viewport height

/** 0..1 handoff progress for a scroll position. */
export function handoffProgress(scrollY: number, viewportHeight: number): number {
  if (viewportHeight <= 0) return 1;
  return clamp01(scrollY / (HANDOFF_DISTANCE * viewportHeight));
}

/** CSS transform for the scene layer (origin at TRIANGLE_ORIGIN) at handoff progress h. */
export function handoffTransform(h: number, width: number, height: number) {
  const dx = LOGO_CENTER - TRIANGLE_ORIGIN.x * width;
  const dy = LOGO_CENTER - TRIANGLE_ORIGIN.y * height;
  return {
    // "+ 0" turns -0 into 0
    x: dx * h + 0,
    y: dy * h + 0,
    scale: 1 + (LOGO_SCALE - 1) * h,
    opacity: 1 - clamp01((h - 0.85) / 0.15),
  };
}

export const logoVisible = (h: number) => h >= 0.9;
