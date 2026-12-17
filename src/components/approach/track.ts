// Approach as a wheel of cards (approach.tsx, after osmo.supply): the five step cards ride a wide arc;
// the scroll, the tabs, a drag or the arrow keys turn it. Pure maths, tested in track.test.ts.

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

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

/** deg between neighbouring cards on the wheel */
export const STEP_DEG = 19;
/** The wheel's radius, in card widths: a wide, gentle arc */
export const RADIUS = 3.4;

/**
 * Where a card sits on the wheel, `offset` cards from the middle (negative: to the left), for a
 * card `width` px wide (after osmo.supply's card arc). The cards ride a large circle whose centre
 * sits far below the middle card: each step round turns a card by STEP_DEG, so it moves out, drops
 * and tilts along the curve. Every card stays sharp and fully readable (no blur: it smears the text).
 *  x, y    px from the middle card's place (y down)
 *  rotate  deg (along the arc)
 */
export function wheelPose(offset: number, width: number) {
  const a = Math.abs(offset);
  const theta = (offset * STEP_DEG * Math.PI) / 180;
  const r = width * RADIUS;
  return {
    x: Math.round(r * Math.sin(theta) * 100) / 100,
    y: Math.round(r * (1 - Math.cos(theta)) * 100) / 100,
    rotate: offset * STEP_DEG,
    z: 10 - Math.round(Math.min(a, 2.5) * 2),
    shown: a < 2.4,
  };
}
