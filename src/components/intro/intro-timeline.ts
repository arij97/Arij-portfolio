// The logo intro (intro.tsx, logo-intro.tsx), after prompt-motion's showreel template: one idea, "every shot is
// made out of the previous one", at 120 BPM (a beat every half second), something new on every beat, springs and
// exponential easing and never a bounce, shapes that turn into the next shot instead of a cut or a crossfade. The
// actors are the four shapes of Arij's mark. Everything here is a pure function of time, so a frame can be checked
// without drawing it: tested in intro-timeline.test.ts.
//
//   beat 1  (0.0–0.5)  a pink pixel snaps in at the centre
//   beat 2  (0.5–1.0)  the pixel turns from a square into a circle, and starts for its place in the mark
//   beat 3  (1.0–1.5)  the other three shapes slide in from outside and lock the mark together (flat)
//   beat 4  (1.5–2.0)  the flat mark turns three-dimensional: the shapes grow their depth, and it starts to turn
//   beats 5–6 (2.0–3.0) it turns all the way round
//   beat 7  (3.0–3.5)  the shapes split apart, each turning a quarter
//   beat 8  (3.5–4.0)  the camera pushes into the gap between them and they leave the frame
//   then    (3.7–4.9)  the black screen is a grid curtain (4 × 3 cells, like slsh.studio's): each cell opens onto the page in
//                      a wave from the top left, leaving thick black borders that thin into the hero's hairline grid

/** Beats per minute, and the length of a beat in s */
export const BPM = 120;
export const BEAT_S = 60 / BPM;
/** The logo's beats (the curtain comes in over the last one) */
export const BEATS = 8;
/** The grid curtain: its cells, when the first starts opening, how long one takes, how far the wave is spread, and the
 * borders: how thick they start (half-width in px), when they start thinning, how long that takes */
export const CURTAIN = { cols: 4, rows: 3, start: 3.7, open: 0.5, wave: 0.4, line: 18, thinFrom: 4.35, thin: 0.55 };
/** s the whole thing takes */
export const INTRO_S = 4.9;
/** s at which the page underneath is handed over (the headline can start writing, the nav shows): the cells are open */
export const LAND_S = 4.4;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Exponential ease-out: fast away, slow in. No overshoot. */
export const expOut = (x: number) => (x >= 1 ? 1 : x <= 0 ? 0 : 1 - 2 ** (-10 * x));
/** Exponential ease-in: slow at first, then fast. */
export const expIn = (x: number) => (x >= 1 ? 1 : x <= 0 ? 0 : 2 ** (10 * x - 10));
/** A critically damped spring settling from 0 to 1: it never overshoots. */
export const settle = (x: number) => {
  const t = clamp01(x);
  return t >= 1 ? 1 : 1 - (1 + 9 * t) * Math.exp(-9 * t);
};
const smoother = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** t in beats */
const beat = (t: number, from: number, to: number) => clamp01((t - from * BEAT_S) / ((to - from) * BEAT_S));

/** Where a shape sits in the finished mark, in units of the mark's height, from its middle */
export type Home = { x: number; y: number };

export type ShapePose = {
  visible: boolean;
  x: number;
  y: number;
  /** how deep it is: 0 flat .. 1 full depth */
  depth: number;
  /** a turn about its own middle, radians */
  rz: number;
};

export type Pose = {
  /** the pixel that becomes the circle, until the real circle takes over */
  pixel: { visible: boolean; x: number; y: number; size: number; morph: number };
  shapes: ShapePose[];
  /** the whole mark's turn about the vertical, radians */
  turn: number;
  /** how far the camera is from the mark, in the mark's heights */
  camera: number;
  /** the page's handed over: the headline can start writing, the nav shows */
  landed: boolean;
  done: boolean;
};

/** How far cell (col, row) of the curtain has opened at time t, 0 shut .. 1 open. The wave runs from the top left. */
export function cellOpen(t: number, col: number, row: number): number {
  const reach = (col + row) / (CURTAIN.cols + CURTAIN.rows - 2); // 0 at the top left, 1 at the bottom right
  return expOut((t - CURTAIN.start - reach * CURTAIN.wave) / CURTAIN.open);
}

/** Half the thickness of the black borders between cells, in px: thick as the cells open, then thinning to a hairline */
export function borderHalf(t: number): number {
  const k = expOut((t - CURTAIN.thinFrom) / CURTAIN.thin);
  return CURTAIN.line + (0.5 - CURTAIN.line) * k;
}

/** 0..1: how far the borders have gone from black to the hero grid's own light grey, over the thinning */
export function borderGrey(t: number): number {
  return expOut((t - CURTAIN.thinFrom - 0.15) / CURTAIN.thin);
}

/** The camera's distance at rest, and where it ends up, inside the gap */
export const CAMERA = { start: 3.1, end: 0.35 };
/** The pixel's size, in the mark's heights, and the circle's (it grows to it while it becomes the circle) */
export const PIXEL = 0.1;

/** The pose of everything at time t (s). `homes[i]` is where shape i sits in the mark; shape 3 is the circle. */
export function poseAt(t: number, homes: readonly Home[], circleSize = 0.32): Pose {
  const n = homes.length;
  const circle = homes[3] ?? { x: 0, y: 0 };
  const outward = (h: Home) => {
    const l = Math.hypot(h.x, h.y) || 1;
    return { x: h.x / l, y: h.y / l };
  };

  // beats 1–2: the pixel snaps in, turns to a circle and goes for its place
  const snap = settle(beat(t, 0, 1));
  const morph = expOut(beat(t, 1, 2));
  const travel = settle(beat(t, 1, 3));
  const pixel = {
    visible: t < 3 * BEAT_S,
    x: circle.x * travel,
    y: circle.y * travel,
    size: PIXEL * snap + (circleSize - PIXEL) * morph * snap,
    morph,
  };

  const depth = expOut(beat(t, 3, 4));
  // beats 4–6: one full turn (ending where it began, so the mark faces you again as it splits)
  const turn = 2 * Math.PI * smoother(beat(t, 3, 6));
  // beat 7 splits them, beat 8 sends them out of the frame
  const split = settle(beat(t, 6, 7));
  const leave = expIn(beat(t, 7, 8));
  const shapes: ShapePose[] = homes.map((h, i) => {
    const dir = outward(h);
    const slide = i === 3 ? 1 : settle(beat(t, 2, 3)); // the circle is already there; the others slide in
    const from = i === 3 ? 0 : 2.6; // outside the frame, along the way out
    const apart = split * 0.55 + leave * 5;
    return {
      visible: i === 3 ? t >= 3 * BEAT_S : t >= 2 * BEAT_S,
      x: h.x + dir.x * (from * (1 - slide) + apart),
      y: h.y + dir.y * (from * (1 - slide) + apart),
      depth,
      rz: (i % 2 ? -1 : 1) * (Math.PI / 2) * split,
    };
  });
  void n;

  return {
    pixel,
    shapes,
    turn,
    camera: CAMERA.start + (CAMERA.end - CAMERA.start) * expIn(beat(t, 7, 8)),
    landed: t >= LAND_S,
    done: t >= INTRO_S,
  };
}
