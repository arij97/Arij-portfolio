// The keychain's motion, pure and tested (swing.test.ts). Units: px and seconds; angles in radians.
// Each tag is a damped pendulum hanging from the ring; the ring itself swings on the clip. Nothing
// moves on its own: motion only comes from the drop-in, the pointer, or a drag, and then settles.

/** px/s²: a lively but not floaty gravity at this scale */
export const GRAVITY = 2600;

export type Swing = { a: number; v: number };

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/**
 * One step of a damped pendulum of length `length` (px): a ← angle, v ← angular velocity.
 * `torque` is extra angular acceleration (rad/s²), e.g. the ring swinging under it. Sub-stepped,
 * so a long frame stays stable.
 */
export function stepSwing(s: Swing, dt: number, length: number, damping: number, torque = 0): Swing {
  const w2 = GRAVITY / Math.max(1, length);
  const n = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / n;
  let { a, v } = s;
  for (let i = 0; i < n; i++) {
    v += (-w2 * Math.sin(a) - damping * v + torque) * h;
    a += v * h;
  }
  return { a, v };
}

/** At rest: small enough angle and speed that nothing is visibly moving. */
export const isSettled = (s: Swing) => Math.abs(s.a) < 0.002 && Math.abs(s.v) < 0.01;

/**
 * The kick a passing pointer gives a tag (rad/s): with the pointer's sideways speed (px/s),
 * stronger the closer it passes (distance within `reach` px), never more than a gentle swing.
 */
export function pointerKick(vx: number, distance: number, reach: number): number {
  const near = Math.max(0, 1 - distance / reach);
  return clamp(vx / 1400, -1, 1) * near * 1.8;
}

/**
 * The drop-in after the intro: px the whole keychain still sits above its rest position, t seconds
 * after it starts falling. It falls in, overshoots a little and settles (a damped spring).
 */
export function dropOffset(t: number, from = 420): number {
  if (t <= 0) return from;
  return from * Math.exp(-5.5 * t) * Math.cos(8 * t);
}

/** The flip, eased: how far a tag has turned over (0 front, 1 back) moving towards `target`. */
export function stepFlip(p: number, target: 0 | 1, dt: number): number {
  const next = p + (target - p) * (1 - Math.exp(-dt * 9));
  return Math.abs(target - next) < 0.001 ? target : next;
}

/** The angle a dragged tag hangs at: towards the pointer from its pivot, within ±70°. */
export function dragAngle(pivotX: number, pivotY: number, x: number, y: number): number {
  // y grows downwards; a tag hanging straight down has angle 0, swinging right is positive
  return clamp(Math.atan2(x - pivotX, Math.max(1, y - pivotY)), -1.2, 1.2);
}
