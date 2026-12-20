/**
 * The intro's timing (after huyml.co's: a character pushes a black wall off the screen and a title is left behind).
 * All of it is a pure function of the time in seconds, so it is easy to test; push-intro.tsx just draws it.
 *
 * The story, over the push: she comes up from the bottom of the screen pushing the black ceiling up, smiling; it gets hard and
 * the ceiling nearly stops (straining); she has to stop, worn out, hand on her head, the ceiling still; then she pushes again,
 * gives it a last shove, lets go and jumps for joy while it rises off the top of the screen on its own.
 */
export const PUSH = { start: 0.3, push: 3.0, coast: 0.6, hold: 0.75, fade: 0.8, exit: 1.14, hand: 0.6 } as const;
/** s: she lets go of the wall */
const RELEASE_S = PUSH.start + PUSH.push;
/** s: the page is handed over (headline can start writing) as the screen fades */
export const LAND_S = RELEASE_S + PUSH.hold; // 4.2
/** s: the intro is over; under 5 s (WCAG 2.2.2) */
export const INTRO_S = LAND_S + PUSH.fade; // 4.7

const clamp01 = (k: number) => Math.min(1, Math.max(0, k));
/** smooth 0 → 1 between a and b (no jerk at either end) */
const smooth = (a: number, b: number, k: number) => {
  const x = clamp01((k - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/**
 * How she is posed: weights of the five drawings, always adding up to 1 (a smooth dissolve from one to the next): 0 walking
 * up to the ceiling, 1 pushing it up, smiling (only at the start), 2 pushing as hard as she can (it comes twice: the hard part,
 * and again after she rests), 3 worn out, 4 jumping for joy.
 */
export const POSE_COUNT = 5;
const poseWeights = (k: number, t: number) => {
  const walk = 1 - smooth(0.04, 0.12, k);
  const smile = smooth(0.04, 0.12, k) * (1 - smooth(0.18, 0.28, k));
  const worn = smooth(0.4, 0.5, k) * (1 - smooth(0.58, 0.68, k));
  const strain = smooth(0.18, 0.28, k) * (1 - smooth(0.4, 0.5, k)) + smooth(0.58, 0.68, k);
  const jump = smooth(RELEASE_S - 0.12, RELEASE_S + 0.08, t); // she lets go and jumps
  const keep = 1 - jump;
  return [walk * keep, smile * keep, strain * keep, worn * keep, jump];
};
/** The wall's speed, relative: steady, slows to a crawl while she strains, stops while she rests, then picks up again */
const speedAt = (k: number) => {
  const slow = smooth(0.2, 0.32, k) * (1 - smooth(0.62, 0.78, k)); // the hard part
  const rest = smooth(0.44, 0.54, k) * (1 - smooth(0.6, 0.7, k)); // stopped
  return smooth(0, 0.07, k) * (1 - 0.8 * slow - 0.2 * rest) * (1 + 0.5 * smooth(0.8, 1, k));
};
/** the wall's travelled distance, 0..1 over the push (the speed added up) */
const STEPS = 240;
const total = (() => {
  let s = 0;
  for (let i = 0; i < STEPS; i++) s += speedAt((i + 0.5) / STEPS) / STEPS;
  return s;
})();
const travelled = (k: number) => {
  const n = Math.max(0, Math.round(clamp01(k) * STEPS));
  let s = 0;
  for (let i = 0; i < n; i++) s += speedAt((i + 0.5) / STEPS) / STEPS;
  return s / total;
};

export type PushPose = {
  /** 0..PUSH.exit: where the black ceiling's lower edge is: the white page's height as a fraction of the screen height (from the bottom) */
  edge: number;
  /** 0..PUSH.hand: how high her hands are (they are on the ceiling's edge until she lets go, then she stays put) */
  hand: number;
  /** 0..1: her jump when she lets go (0 before and after) */
  hop: number;
  /** the drawings' weights (see poseWeights), adding up to 1 */
  pose: number[];
  /** -1..1: where her legs are in the stride (0 when she is not walking) */
  stride: number;
  /** 0..1: the small lift of each step (0 when she is not walking) */
  step: number;
  /** 1 → 0: how opaque the whole screen is; 0 once the page shows */
  screen: number;
  done: boolean;
};

export function pushAt(t: number): PushPose {
  const k = clamp01((t - PUSH.start) / PUSH.push);
  const m = clamp01((t - RELEASE_S) / PUSH.coast);
  // pushing: the wall goes as far as her hands can take it; then it slides the rest of the way off by itself, slowing as it goes
  // (a smooth hand-over: the coast starts at the speed the push ended at and slows to a stop, so nothing kicks at the release)
  const D = PUSH.exit - PUSH.hand;
  const v0 = ((speedAt(1) / total) * PUSH.hand) / PUSH.push; // screen widths per second at the release
  const coast = (m * m * m - 2 * m * m + m) * v0 * PUSH.coast + (-2 * m * m * m + 3 * m * m) * D;
  const edge = PUSH.hand * travelled(k) + coast;
  const walking = k > 0 && k < 1 ? Math.min(1, speedAt(k) * 1.6) : 0;
  const phase = (travelled(k) * PUSH.hand) * 2 * Math.PI * 7; // faster wall, faster feet
  const j = clamp01((t - RELEASE_S - 0.05) / 0.6);
  return {
    edge,
    hand: Math.min(edge, PUSH.hand),
    hop: Math.sin(Math.PI * j),
    pose: poseWeights(k, t),
    stride: Math.sin(phase) * walking,
    step: Math.abs(Math.sin(phase)) * walking,
    screen: 1 - clamp01((t - LAND_S) / PUSH.fade),
    done: t >= INTRO_S,
  };
}
