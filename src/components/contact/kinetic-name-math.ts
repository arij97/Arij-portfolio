// The footer name's short reel (kinetic-name.tsx), as pure maths: tested in kinetic-name-math.test.ts.
// Nothing here is random: every letter and shape gets its own fixed numbers from its index.
//
//   0.0 – 0.9   a few squares and circles pop in behind
//   0.2 – 2.4   the letters fly in from depth, one after another, and land
//   2.0 – 3.4   the shapes shrink away
//   3.4 – 4.0   the name stands still, sharp
//
// Units: x, y and z are in line-heights (1 = the height of the name's line); y is up, z is toward you.

export const REEL_S = 4;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const inOutCubic = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};
export const outCubic = (x: number) => 1 - (1 - clamp01(x)) ** 3;
/** Overshoots a little, then settles: a thing snapping into place */
export const outBack = (x: number) => {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};

/** A fixed pseudo-random number 0..1 for (index, salt): the same every time, on every machine */
export function hash(i: number, salt: number): number {
  const s = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export type LetterPose = { dx: number; dy: number; dz: number; rx: number; ry: number; rz: number; s: number; a: number };

/** Where letter i of n is, relative to its place in the finished name, at time t. */
export function letterPose(t: number, i: number, n: number): LetterPose {
  void n;
  const tin = 0.2 + i * 0.07;
  const land = outBack((t - tin) / 0.7);
  const away = 1 - land;
  const a = clamp01(((t - tin) / 0.7) * 3);
  if (t >= REEL_S) return { dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0, s: 1, a: 1 };
  // before it lands it hangs deep and low, a little to one side and turned; (+ 0 turns a harmless −0 into 0)
  return {
    dx: (hash(i, 1) - 0.5) * 1.2 * away + 0,
    dy: -0.9 * away + 0,
    dz: -4 * away + 0,
    rx: 0,
    ry: 0,
    rz: (hash(i, 3) - 0.5) * 2 * away + 0,
    s: 1,
    a,
  };
}

export type ShapeKind = "square" | "circle";
export type ShapePose = { kind: ShapeKind; color: "pink" | "white" | "grey"; x: number; y: number; size: number; rot: number; a: number };

/** How many shapes sit behind the name */
export const SHAPES = 6;

/**
 * Shape k at time t. x is across the stage, −1..1 (left to right), y in line-heights. It pops in at
 * its place and shrinks away from 2 s to 3.4 s.
 */
export function shapePose(t: number, k: number): ShapePose {
  const kind: ShapeKind = k % 3 === 1 ? "circle" : "square";
  const color = k % 3 === 0 ? "pink" : k % 3 === 1 ? "white" : "grey";
  const pop = outBack((t - 0.08 * k) / 0.45);
  const gone = 1 - inOutCubic((t - 2) / 1.4);
  const size = (0.22 + 0.26 * hash(k, 13)) * pop * gone;
  return {
    kind,
    color,
    x: (k - 2.5) / 2.9 + (hash(k, 11) - 0.5) * 0.12,
    y: (hash(k, 12) - 0.5) * 0.7,
    size,
    rot: t * (0.5 + 0.5 * hash(k, 14)) * (k % 2 ? 1 : -1),
    a: clamp01((t - 0.08 * k) / 0.2) * gone,
  };
}
