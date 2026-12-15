// The intro's "focus pull": from blur to focus in about three seconds, on top of the real hero.
// No gate and no counter: the page scrolls from the start, and any input jumps to the end.
//   0.0       first paint is soft: the hero sits behind the mist, the cards scattered; the name blurred
//   0.15–1.35 the name sharpens left to right (a focus lens passing over it)
//   0.75–2.1  the mist clears with the same left-to-right sweep
//   0.8–2.3   the cards settle into the fan, middle first, each from its own depth
//   0.75–2.7  "What I do" drifts in behind, slower (parallax)
//   1.5       the hero "lands" (its glow and the FO square play, globals.css html[data-landed])
//   1.95–2.7  the name lifts and fades; the logo and nav appear
//   2.25–3.0  the middle card's caption rises: the invitation to explore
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
  /** 0..1 where the focus lens has reached across the name (left to right) */
  nameLens: number;
  /** px of blur still on the name */
  nameBlur: number;
  /** 0..1 the name lifting and fading away */
  nameOut: number;
  /** 0..1 where the clear edge has reached across the mist (left to right) */
  mistLens: number;
  /** 0..1 the faint "What I do" drifting in */
  ghost: number;
  /** 0..1 the middle card's caption rising */
  caption: number;
  /** the hero's own arrival can start */
  landed: boolean;
  /** the logo and nav show */
  logo: boolean;
  /** the intro is over */
  done: boolean;
};

export function pullFrame(t: number): PullFrame {
  const nameLens = phase(t, 0.15, 1.35);
  return {
    nameLens,
    nameBlur: Math.round(8 * (1 - nameLens) * 10) / 10,
    nameOut: phase(t, 1.95, 2.7),
    mistLens: phase(t, 0.75, 2.1),
    ghost: phase(t, 0.75, 2.7),
    caption: phase(t, 2.25, 3.0),
    landed: t >= 1.5,
    logo: t >= 1.95,
    done: t >= PULL_DURATION,
  };
}

/**
 * 0..1: how far a fan card has arrived, `t` seconds in. `distance` is how many cards it sits from
 * the middle: the middle one comes first, its neighbours a beat later (staggered).
 */
export function cardArrival(t: number, distance: number): number {
  const start = 0.8 + 0.15 * Math.min(2, Math.abs(distance));
  return smoothstep((t - start) / 1.2);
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

/**
 * A lens edge moving left to right, as a CSS mask: `behind` where the edge has passed, `ahead`
 * where it hasn't, with a soft band between. `at` 0 = the edge is off the left side, 1 = it has
 * passed the right side. Mist: clear behind. Name: solid behind, faint ahead.
 */
export function lensMask(at: number, behind: string, ahead: string): string {
  const edge = clamp01(at) * 130;
  return `linear-gradient(90deg, ${behind} ${(edge - 30).toFixed(1)}%, ${ahead} ${edge.toFixed(1)}%)`;
}
