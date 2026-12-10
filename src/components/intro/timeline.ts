// Timing for the intro, in seconds. See docs/superpowers/specs/2026-12-10-animated-intro-design.md.
//   0.0–0.6  outline fades in
//   0.6–2.0  light travels the three edges
//   2.0–2.6  floor glow and name fade in
//   0.0–2.6  loader counts 0 → 100%
//   2.6+     loader at 100%: the handoff plays on its own (ENTER_DURATION)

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
// Once the loader reaches 100% (not on scroll), the orb spreads open onto the page (spreadFrame),
// then the intro is removed for good.

/** Seconds the handoff takes once the loader has lit up: smooth, not rushed. */
export const ENTER_DURATION = 1.15;

/** 0..1 handoff progress, eased, `elapsed` seconds after it starts. */
export function enterProgress(elapsed: number): number {
  return ease(clamp01(elapsed / ENTER_DURATION));
}

/** Where the orb sits in the scene layer, as fractions of its width/height (dead center). */
export const SHAPE_ORIGIN = { x: 0.5, y: 0.5 } as const;

const SWELL = 0.9; // the layer grows to 1 + SWELL
const BLUR = 14; // px at the end
const SOFT = 160; // px, soft edge of the window at full size

/**
 * The orb spreads open onto the page, at handoff progress h (0..1):
 * - a soft round window (`hole`, px in the layer) opens from the orb's centre, slowly at first,
 *   then wide past the corners, showing the hero behind;
 * - meanwhile the scene swells (`scale`) and softens (`blur`), as if the orb melts outward;
 * - the loader (`copy`) clears in the first half; the layer fades out over the last 20%.
 */
export function spreadFrame(h: number, width: number, height: number) {
  const scale = 1 + SWELL * h * h;
  const soft = SOFT * h;
  // Enough to clear the half-diagonal (soft edge included), in the layer's own units
  const reach = (Math.hypot(width, height) / 2 + SOFT) / (1 + SWELL);
  return {
    scale,
    blur: BLUR * h * h,
    hole: reach * h ** 2.2 + 0, // "+ 0" turns -0 into 0
    soft,
    opacity: 1 - clamp01((h * 100 - 80) / 20),
    copy: Math.max(0, 1 - h * 2),
  };
}

/** The hero's red shadows start settling in once the window is opening. */
export const heroLands = (h: number) => h >= 0.35;
export const logoVisible = (h: number) => h >= 0.85;
