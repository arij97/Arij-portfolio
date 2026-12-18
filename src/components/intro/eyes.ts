// The intro's two eyes (intro.tsx), as pure maths: tested in eyes.test.ts. They dart about the
// room in quick glances with little pauses, blink now and then (once twice in a row), and at the
// end look straight at you and blink as the focus square opens between them.

/** s the eyes look around before the focus square opens */
export const EYES_S = 2.6;

/** Where they glance, in turn: [time s, x, y], x / y in −1..1 (right, down) */
const GLANCES: [number, number, number][] = [
  [0, 0, 0],
  [0.3, -0.9, -0.35],
  [0.75, 0.95, -0.2],
  [1.1, 0.55, 0.75],
  [1.45, -0.75, 0.6],
  [1.85, 0.1, -0.95],
  [2.25, 0, 0],
];
/** When they blink (s); the 1.5 and 1.68 pair is a quick double blink */
const BLINKS = [0.62, 1.5, 1.68, 2.42];
const BLINK_S = 0.16;

/** The glance they're heading for at time t */
export function glanceAt(t: number): { x: number; y: number } {
  let g = GLANCES[0]!;
  for (const k of GLANCES) if (t >= k[0]) g = k;
  return { x: g[1], y: g[2] };
}

/** How open the eyes are at time t: 1 open, 0 shut (a quick close and open around each blink) */
export function openAt(t: number): number {
  let open = 1;
  for (const b of BLINKS) {
    const x = (t - b) / BLINK_S;
    if (x > -1 && x < 1) open = Math.min(open, Math.abs(x) ** 0.8);
  }
  return open;
}

/** One step of the gaze toward its target: quick darts that settle (dt s) */
export function stepGaze(g: { x: number; y: number }, target: { x: number; y: number }, dt: number) {
  const k = 1 - Math.exp(-dt * 16);
  return { x: g.x + (target.x - g.x) * k, y: g.y + (target.y - g.y) * k };
}

/** The pointer, as a gaze toward it from the middle of the screen (−1..1, clamped) */
export function gazeToward(px: number, py: number, w: number, h: number) {
  const c = (v: number) => Math.max(-1, Math.min(1, v));
  return { x: c(((px - w / 2) / (w / 2)) * 1.4), y: c(((py - h / 2) / (h / 2)) * 1.4) };
}
