// Timing for the intro, in seconds. See docs/superpowers/specs/2026-12-10-animated-intro-design.md.
//   0.0–0.6  outline fades in
//   0.6–2.0  light travels the three edges
//   2.0–2.6  floor glow and name fade in
//   0.0–2.6  loader counts 0 → 100%
//   2.6+     loader lights up for LIT_HOLD, then the handoff plays on its own (ENTER_DURATION)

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

// ── Loader ─────────────────────────────────────────────────────────────────────

/** Loader percent (whole numbers) at time t: it fills over the intro, then lights up. */
export function loaderPercent(t: number): number {
  return Math.round(100 * clamp01(t / INTRO_DURATION));
}

// ── Enter handoff ──────────────────────────────────────────────────────────────
// Once the loader lights up (not on scroll), the scene shrinks into the site logo and blurs out,
// then the intro is removed for good.

/** Seconds the loader stays lit at 100% before going in. */
export const LIT_HOLD = 0.35;

/** Seconds the handoff takes once the loader has lit up: quick. */
export const ENTER_DURATION = 0.7;

/** 0..1 handoff progress, eased, `elapsed` seconds after it starts. */
export function enterProgress(elapsed: number): number {
  return ease(clamp01(elapsed / ENTER_DURATION));
}

/** Where the square sits in the scene layer, as fractions of its width/height (dead center). */
export const SHAPE_ORIGIN = { x: 0.5, y: 0.5 } as const;
/** Logo center, in px from the top-left of the viewport. */
export const LOGO_CENTER = 32;
const LOGO_SCALE = 0.15;
const ARRIVE = 0.85; // handoff progress at which the triangle reaches the logo spot

/**
 * CSS transform for the scene layer (origin at SHAPE_ORIGIN) at handoff progress h.
 * `target` is the logo's centre in the viewport (measured from the page; defaults to 32px, 32px).
 */
export function handoffTransform(
  h: number,
  width: number,
  height: number,
  target: { x: number; y: number } = { x: LOGO_CENTER, y: LOGO_CENTER },
) {
  const dx = target.x - SHAPE_ORIGIN.x * width;
  const dy = target.y - SHAPE_ORIGIN.y * height;
  // Travel and shrink finish at 85%, so the swap to the logo mark happens in place.
  const travel = clamp01(h / ARRIVE);
  // Then, over the last 15%, the triangle fades and blurs out as the mark sharpens in.
  // (h * 100 - 85) / 15 instead of (h - 0.85) / 0.15 stays exact at h = 1.
  const swap = clamp01((h * 100 - ARRIVE * 100) / 15);
  return {
    // "+ 0" turns -0 into 0
    x: dx * travel + 0,
    y: dy * travel + 0,
    scale: 1 + (LOGO_SCALE - 1) * travel,
    opacity: 1 - swap,
    /** px */
    blur: 8 * swap,
  };
}

export const logoVisible = (h: number) => h >= 0.9;
