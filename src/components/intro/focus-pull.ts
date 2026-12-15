// The intro: blurry vision, brought into focus, in about three seconds, on top of the real hero.
// No gate: the page scrolls from the start, and any input jumps to the end.
//   0.0–1.2   "Blurry / vision ?" fills the screen, huge, pale and very blurred; a FOCUS readout
//             counts 00% → 100% as the question sharpens and darkens (a focus readout, not a loader)
//   1.2–2.0   a pink focus square grows out of the middle of the screen: inside it the real hero is
//             sharp, outside the question still hangs; it grows past the screen's edges
//   1.6–2.9   the hero cards settle into the fan, middle first; "What I do" drifts in behind
//   2.0       the hero "lands" (its glow and the FO square play)
//   2.6–3.0   the logo and nav appear; the middle card's caption rises
//   3.0       done: the intro is removed

export const PULL_DURATION = 3.0;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** t² (3 − 2t), clamped: slow in, slow out. */
export const smoothstep = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** Eased 0..1 progress of t through [start, end]. */
const phase = (t: number, start: number, end: number) => smoothstep((t - start) / (end - start));

export type PullFrame = {
  /** 0..1 how far the question has come into focus */
  focus: number;
  /** px of blur on the question */
  questionBlur: number;
  /** 0..1 the question's opacity: pale at first, full once sharp */
  questionOpacity: number;
  /** the FOCUS readout, whole percent */
  percent: number;
  /** 0..1 the readout's opacity (it goes once the square opens) */
  readout: number;
  /** 0..1 the focus square's size: 0 a point in the middle, 1 past every edge of the screen */
  lens: number;
  /** 0..1 the square's pink frame (it fades as it leaves the screen) */
  frame: number;
  /** 0..1 the faint "What I do" drifting in */
  ghost: number;
  /** 0..1 the middle card's caption rising */
  caption: number;
  /** the hero "lands" (its glow and the FO square play) */
  landed: boolean;
  /** the logo and nav show */
  logo: boolean;
  /** the intro is over */
  done: boolean;
};

export function pullFrame(t: number): PullFrame {
  const focus = phase(t, 0, 1.2);
  const lens = smoothstep((t - 1.2) / 0.8);
  return {
    focus,
    questionBlur: Math.round(24 * (1 - focus) * 10) / 10,
    questionOpacity: 0.15 + 0.85 * focus,
    percent: Math.round(100 * clamp01(t / 1.2)),
    readout: 1 - phase(t, 1.2, 1.45),
    lens,
    frame: lens > 0 ? 1 - phase(t, 1.75, 2.0) : 0,
    ghost: phase(t, 1.6, 2.9),
    caption: phase(t, 2.5, 3.0),
    landed: t >= 2.0,
    logo: t >= 2.6,
    done: t >= PULL_DURATION,
  };
}

/**
 * The opaque cover with a square hole in the middle, as a CSS clip-path: `lens` 0 = no hole yet,
 * 1 = a square that overhangs every edge of a W × H screen. Even-odd fill cuts the hole.
 */
export function lensHole(lens: number, w: number, h: number): string {
  const side = clamp01(lens) * Math.max(w, h) * 1.1;
  const x1 = (w - side) / 2;
  const y1 = (h - side) / 2;
  const x2 = x1 + side;
  const y2 = y1 + side;
  const px = (v: number) => `${v.toFixed(1)}px`;
  return `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${px(x1)} ${px(y1)}, ${px(x2)} ${px(y1)}, ${px(x2)} ${px(y2)}, ${px(x1)} ${px(y2)}, ${px(x1)} ${px(y1)})`;
}

/**
 * 0..1: how far a fan card has arrived, `t` seconds in. `distance` is how many cards it sits from
 * the middle: the middle one comes first, its neighbours a beat later (staggered). It starts as
 * the focus square opens, so the cards settle inside it.
 */
export function cardArrival(t: number, distance: number): number {
  const start = 1.6 + 0.15 * Math.min(2, Math.abs(distance));
  return smoothstep((t - start) / 1.0);
}

/**
 * What a card still carries on top of its fan pose while it arrives (a = 0 scattered, 1 settled):
 * pushed out wider and lower, smaller and softer. Cards further from the middle start deeper,
 * so the fan reads as layers coming forward (depth).
 */
export function arrivePose(a: number, distance: number) {
  const r = 1 - clamp01(a);
  const depth = Math.min(2, Math.abs(distance));
  return {
    spread: 1 + 0.35 * r,
    y: r * (14 + depth * 8),
    scale: 1 - r * (0.06 + depth * 0.03),
    blur: r * 10,
    opacity: 0.15 + 0.85 * (1 - r),
  };
}
