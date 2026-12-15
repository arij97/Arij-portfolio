// Misted-glass intro: timing and geometry, in seconds and in a 1920 × 1080 "comp" fitted to the screen.
//   0.0–0.5  the page sits behind misted glass; "Your vision is blurry?" fades in
//   0.5–2.6  a clear trail wipes a spiral through the mist, led by the pink focus square;
//            the counter runs 00% → 100% with it
//   2.6+     the handoff (ENTER_DURATION): the square and copy go, the clear patch grows over the
//            whole screen, leaving the sharp hero

export const INTRO_DURATION = 2.6;
const WIPE_START = 0.5;

/** Reduced motion: the line shows for a moment, then the mist simply goes. */
export const REDUCED_HOLD = 1.2;

/** The spiral the trail follows (comp px). */
export const PATH =
  "M919.486 547.507C899.916 481.274 1030.31 451.248 1074.72 498.165C1090.28 514.612 1103.31 591.523 1019.5 625.5" +
  "C927 663 762.922 637.74 788.275 514.612C804.037 438.067 910.59 386.617 961.741 377.257" +
  "C1088.06 354.142 1125.09 413.127 1153 440.379C1230.39 515.943 1236.2 660.976 992.431 730.647" +
  "C831.999 776.5 631.999 620.5 754 448.5";

/** Middle of the wiped patch: the clear area grows from here. */
export const CENTER = { x: 958, y: 555 } as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** t² (3 − 2t), clamped. */
export const smoothstep = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** 0..1: how much of the spiral is wiped, `t` seconds in. Eases in and out, never goes back. */
export function wipeShown(t: number): number {
  return smoothstep((t - WIPE_START) / (INTRO_DURATION - WIPE_START));
}

/** The counter: whole percent of the wipe. */
export function loaderPercent(t: number): number {
  return Math.round(100 * wipeShown(t));
}

/** "00%"…"100%": always at least two digits. */
export const formatPercent = (p: number) => `${String(p).padStart(2, "0")}%`;

/** The line's blur in px: soft at first, sharp once the wipe is three-quarters done (blur → focus). */
export function lineBlur(shown: number): number {
  return Math.round(8 * (1 - smoothstep(shown / 0.75)) * 10) / 10;
}

/** Trail width in comp px: finger-thin at first, widening over the first fifth of the wipe. */
export function brushWidth(shown: number): number {
  return 300 * (0.35 + 0.65 * smoothstep(shown / 0.2));
}

/** Fits the 1920 × 1080 comp so it covers a W × H screen, centred. */
export function fitComp(w: number, h: number) {
  const s = Math.max(w / 1920, h / 1080);
  return { s, ox: (w - 1920 * s) / 2, oy: (h - 1080 * s) / 2 };
}

// ── Handoff ──────────────────────────────────────────────────────────────────

export const ENTER_DURATION = 1.0;

/**
 * The handoff, `elapsed` seconds after the wipe completes (or Skip / Esc):
 * - square: the focus square fades out first
 * - copy:   the line and counter fade out
 * - expand: the clear patch scales up about CENTER (1 → 7, accelerating) until it covers the screen
 * - mist:   whatever mist is left fades at the very end, so nothing can stay stuck on screen
 */
export function outroFrame(elapsed: number) {
  const h = clamp01(elapsed / ENTER_DURATION);
  const grow = clamp01((h - 0.3) / 0.7);
  return {
    square: 1 - clamp01(h / 0.3),
    copy: 1 - clamp01((h - 0.1) / 0.35),
    expand: 1 + 6 * grow * grow,
    mist: 1 - clamp01((h - 0.75) / 0.25),
  };
}

/** The hero's own arrival can start halfway through the handoff; the logo shows near the end. */
export const heroLands = (elapsed: number) => elapsed / ENTER_DURATION >= 0.5;
export const logoVisible = (elapsed: number) => elapsed / ENTER_DURATION >= 0.85;
