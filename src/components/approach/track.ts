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

/** px between neighbouring cards, beyond their own width */
export const GAP = 36;

/**
 * Where a card floats, `offset` cards from the middle (negative: to the left), for a card `width` px
 * wide. The cards drift side by side in a loose row, as if on water: the middle one lifted highest,
 * upright and full size; the others sit lower and a little smaller, each with a slight tilt and a
 * soft rise and fall along the row (a wave that moves only with the scroll, never on its own).
 *  x, y    px from the middle card's place (y down)
 *  rotate  deg
 *  scale   1 in the middle
 *  lift    0..1: how high it floats (drives its shadow)
 */
export function floatPose(offset: number, width: number) {
  const a = Math.abs(offset);
  const near = Math.min(a, 2);
  const round = (v: number, d = 100) => Math.round(v * d) / d;
  return {
    x: round(offset * (width * 0.92 + GAP)),
    y: round(near * 26 + Math.sin(offset * Math.PI) * 10),
    rotate: round(Math.sin(offset * 1.3) * 2.5),
    scale: round(1 - near * 0.06, 1000),
    lift: round(Math.max(0, 1 - a), 1000),
    z: 10 - Math.round(Math.min(a, 2.5) * 2),
    shown: a < 2.4,
  };
}
