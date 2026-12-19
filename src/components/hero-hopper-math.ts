// The hero's writing square (hero-hopper.tsx), as pure maths: tested in hero-hopper-math.test.ts.

/** ms a hop between neighbouring letters takes (longer for a longer hop), and ms of the squash on landing */
export const HOP_MIN_MS = 140;
export const HOP_MAX_MS = 320;
export const LAND_MS = 60;
/** ms of the last jump, the long one from the full stop into the pattern */
export const HOME_MS = 700;

/** A letter it can land on: where its top-centre is, in px on the hero */
export type Spot = { x: number; y: number };

/** How long a hop from a to b takes: quick between neighbours, a little longer across the line break */
export function hopMs(a: Spot, b: Spot): number {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  return Math.round(Math.min(HOP_MAX_MS, Math.max(HOP_MIN_MS, HOP_MIN_MS + d * 0.12)));
}

/** The whole writing, in ms: every hop and landing, plus the start (the square coming in to the first letter) */
export function writingMs(spots: readonly Spot[], start: Spot, home = false): number {
  let total = hopMs(start, spots[0] ?? start) + LAND_MS + (home ? HOME_MS : 0);
  for (let i = 1; i < spots.length; i++) total += hopMs(spots[i - 1]!, spots[i]!) + LAND_MS;
  return total;
}

const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

/** Where the square is part-way through a hop from a to b (k 0..1): along the ground, lifted in an arc, turning a quarter */
export function hopPose(a: Spot, b: Spot, k: number, lift: number) {
  const e = easeInOut(Math.min(1, Math.max(0, k)));
  return {
    x: a.x + (b.x - a.x) * e,
    y: a.y + (b.y - a.y) * e - 4 * lift * k * (1 - k),
    /** a quarter turn each hop, so it lands as upright as it left */
    turn: (Math.PI / 2) * e,
  };
}

/** The squash as it lands (k 0..1 through LAND_MS): flat and wide, then back to square */
export function squash(k: number): { sx: number; sy: number } {
  const c = Math.min(1, Math.max(0, k));
  const dip = Math.sin(Math.PI * c) * 0.22;
  return { sx: 1 + dip, sy: 1 - dip };
}
