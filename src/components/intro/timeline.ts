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
// Once the loader reaches 100% (not on scroll), the view flies through the doorway (flyFrame),
// then the intro is removed for good.

/** Seconds the handoff takes once the loader has lit up: smooth, not rushed. */
export const ENTER_DURATION = 1.15;

/** 0..1 handoff progress, eased, `elapsed` seconds after it starts. */
export function enterProgress(elapsed: number): number {
  return ease(clamp01(elapsed / ENTER_DURATION));
}

/** Where the doorway sits in the scene layer, as fractions of its width/height (dead center). */
export const SHAPE_ORIGIN = { x: 0.5, y: 0.5 } as const;

// ── Corridor scene ─────────────────────────────────────────────────────────────

/**
 * Half-size of the glowing doorway, in viewport heights (so 0.06 = 6% of the screen height):
 * a small light far down a dark corridor. Wide and low on wide screens; taller on phones.
 */
export function doorSize(width: number, height: number): { x: number; y: number } {
  const aspect = width / Math.max(1, height);
  return aspect >= 1.2 ? { x: Math.min(0.14, aspect * 0.08), y: 0.06 } : { x: aspect * 0.12, y: 0.08 };
}

/**
 * The walk at loader progress t (0..1):
 * - depth: 0 near you, 1 at the doorway (eases out as it arrives)
 * - scale: the figure's size relative to where it starts
 * - focus: 0 a soft red blur, 1 crisp edges (blur to focus)
 */
export function walkFrame(t: number) {
  const x = clamp01(t);
  const depth = 1 - (1 - x) * (1 - x);
  return { depth, scale: 1 - 0.78 * depth, focus: ease(x) };
}

// ── Fly-through ──────────────────────────────────────────────────────────────

/**
 * The view flies through the doorway at handoff progress h (0..1): the scene pushes forward
 * (scale, origin at the doorway), faster and faster, until the red light fills the screen; then
 * it fades out (opacity) onto the black hero. The loader (`copy`) clears in the first half.
 */
export function flyFrame(h: number) {
  return {
    scale: 1 + 11 * h ** 2.6,
    blur: 6 * h * h,
    opacity: 1 - clamp01((h * 100 - 65) / 35),
    copy: Math.max(0, 1 - h * 2),
  };
}

/** The hero's red shadows start settling in as you pass through the light. */
export const heroLands = (h: number) => h >= 0.5;
export const logoVisible = (h: number) => h >= 0.85;
