// Approach as a card track (approach.tsx): five step cards on a sideways track, the one in the middle
// flat and sharp, its neighbours sliding off to the sides and curling away, stretched, softened and
// split faintly pink / violet at the edges (the Warp Cards principle in our style). The scroll moves
// the track. Pure maths, tested in track.test.ts.

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** t² (3 − 2t), clamped. */
const smoothstep = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

/** vh of scroll per step while the track is pinned */
export const STEP_VH = 70;

/** 0..1 progress through the pinned run, from its top (px, relative to the screen). */
export function runProgress(top: number, height: number, viewport: number): number {
  const run = height - viewport;
  return run <= 0 ? 0 : clamp(-top / run, 0, 1);
}

/** Holds on each card only briefly, then glides smoothly to the next (in card units). */
export function settle(x: number): number {
  const i = Math.floor(x);
  const f = clamp((x - i - 0.05) / 0.9, 0, 1); // a brief hold, then a long, soft glide
  return i + f * f * (3 - 2 * f);
}

/**
 * Where a card sits `offset` cards from the middle (negative: to the left). The middle card is flat
 * and sharp; past about a third of a card the track bends it: it moves out further, turns its outer
 * edge away, stretches up and down, softens and picks up a faint pink / violet edge split.
 *  x       % of a card's width from the centre
 *  turn    deg (rotateY; the outer edge goes back)
 *  scale   overall size; stretch: extra height
 *  blur    px; split: px the pink and violet edges sit apart
 */
export function trackPose(offset: number) {
  const a = Math.abs(offset);
  const s = Math.sign(offset);
  const bend = smoothstep((a - 0.35) / 0.95);
  return {
    x: offset * 96 + s * 50 * bend * bend,
    turn: s * 50 * bend,
    scale: 1 - Math.min(1, a) * 0.14,
    stretch: 1 + 0.3 * bend * bend,
    blur: Math.round(5 * bend * 100) / 100,
    split: Math.round(3 * bend * 100) / 100,
    z: 10 - Math.round(Math.min(a, 2.5) * 2),
    shown: a < 2.2,
  };
}
