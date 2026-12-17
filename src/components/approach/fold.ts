// The Approach duo card's fold (after Uberdesigner's duo-card brief, in Arij's design), as pure
// maths: tested in fold.test.ts. One linear clock t from 0 (folded) to 1 (open) over FOLD_S; every
// visual value is derived from the leaf's angle, so folding is simply the unfold played backwards,
// and a click mid-way turns it around from where it is.

/** seconds for a full unfold (or fold) */
export const FOLD_S = 1.5;
/** s: when the proof rows start rising in, and the beat between them */
export const REVEAL_AT = 1.08;
export const REVEAL_STAGGER = 0.09;
export const REVEAL_FOR = 0.2;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const round = (n: number) => Math.round(n * 10000) / 10000;

/** Everything the card's CSS reads, at clock t (0..1) */
export function foldVars(t: number) {
  const c = clamp01(t);
  const p = (1 - Math.cos(Math.PI * c)) / 2; // sine in-out
  const angle = p * Math.PI; // the leaf: 0 folded → π open
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    /** the left leaf's rotateY, degrees: 180 lying on the right leaf → 0 open */
    turn: round(180 - p * 180),
    /** the card's width: 0 one leaf → 1 two leaves */
    spread: round(Math.max(0, -cos)),
    /** the inside turning from black to violet */
    night: round((1 - cos) / 2),
    /** the cover's blur toward its free edge (strongest standing upright) */
    blurCover: round(sin),
    /** the inside leaf's blur: clears well before it lands */
    blurInside: round(sin * sin),
    /** the right leaf's hinge corners: rounded under the cover, square once open */
    hingeK: round(Math.max(0, cos)),
    state: c === 0 ? "folded" : c === 1 ? "open" : "moving",
  } as const;
}

/** How far proof row k has risen in (0..1) at clock t: one after another, from 1.08 s */
export function reveal(t: number, k: number) {
  const x = clamp01((clamp01(t) * FOLD_S - REVEAL_AT - k * REVEAL_STAGGER) / REVEAL_FOR);
  return round(1 - (1 - x) * (1 - x));
}

/** One step of the clock toward its target (open: 1, folded: 0), dt in seconds */
export function stepClock(t: number, open: boolean, dt: number) {
  return clamp01(t + (open ? 1 : -1) * (dt / FOLD_S));
}
