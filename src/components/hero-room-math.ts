// The hero's three.js colour room (hero-room.tsx), as pure maths: tested in hero-room-math.test.ts.

/** The room: 10 wide, 6 tall, 24 deep (x, y, z in world units); the open end faces the camera */
export const ROOM = { w: 10, h: 6, d: 24 } as const;

/** The camera's walk: where it starts (outside, looking in) and where it ends (near the back wall) */
export const CAM = { fov: 50, z0: 10.5, z1: -2.6, y: 0.35 } as const;

/** The still view for reduced motion: part of the way in */
export const STILL_P = 0.35;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/** How far through the pinned scroll the hero is, 0..1; null when it isn't pinned (a phone) */
export function pinProgress(sectionTop: number, sectionHeight: number, vh: number): number | null {
  const run = sectionHeight - vh;
  if (run < 8) return null;
  return clamp01(-sectionTop / run);
}

/** Not pinned: the room still moves a little as the hero scrolls past, 0.15..0.55 */
export function walkProgress(sectionTop: number, sectionHeight: number): number {
  return 0.15 + 0.4 * clamp01(-sectionTop / Math.max(1, sectionHeight));
}

/** Where the camera is along the room for progress p: eased, so it leaves and arrives gently */
export function cameraZ(p: number): number {
  return CAM.z0 + (CAM.z1 - CAM.z0) * ease(p);
}

/** The pointer's place across the screen as a lean, −1..1, 0 when it's away */
export function lean(pointer: number | null, size: number): number {
  if (pointer === null || size <= 0) return 0;
  return Math.max(-1, Math.min(1, (pointer / size - 0.5) * 2));
}

/** The logo's slow float, world units (smaller than the card's: the room is big) */
export function floatPose(t: number) {
  return {
    bob: Math.sin(t * 0.7) * 0.12,
    drift: Math.sin(t * 0.3 + 1.2) * 0.1,
    sway: Math.sin(t * 0.32) * 0.5,
    nod: Math.sin(t * 0.41 + 0.6) * 0.12,
    roll: Math.sin(t * 0.27 + 2.1) * 0.05,
    puff: 1 + Math.sin(t * 1.4) * 0.025,
  };
}
