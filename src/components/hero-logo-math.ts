// The hero's one big puffy KORA logo (hero-logo.tsx), as pure maths: tested in hero-logo-math.test.ts.

import { KORA_BOX } from "./hero-logo-data";

/** The logo's width over its height */
export const LOGO_ASPECT = KORA_BOX.w / KORA_BOX.h;

/** How tall the logo is in world units: 60% of the hero's height, or 72% of its width on a tall, narrow phone screen */
export function logoHeight(halfW: number, halfH: number): number {
  return Math.min(halfH * 2 * 0.6, (halfW * 2 * 0.72) / LOGO_ASPECT);
}

/** The pointer's place across the hero as a lean, −1..1 (left/up to right/down), 0 when it's away */
export function lean(pointer: number | null, size: number): number {
  if (pointer === null || size <= 0) return 0;
  return Math.max(-1, Math.min(1, (pointer / size - 0.5) * 2));
}

/** One slow, bouncy float: where the logo is, turned and lifted, `t` seconds in. Never still, never far. */
export function floatPose(t: number) {
  return {
    /** world units up and down */
    bob: Math.sin(t * 0.7) * 0.3,
    /** world units sideways */
    drift: Math.sin(t * 0.3 + 1.2) * 0.25,
    /** a slow sway left and right, never turned away */
    sway: Math.sin(t * 0.32) * 0.5,
    nod: Math.sin(t * 0.41 + 0.6) * 0.12,
    roll: Math.sin(t * 0.27 + 2.1) * 0.05,
    /** a soft breathing, like a cushion: 1 ± 2.5% */
    puff: 1 + Math.sin(t * 1.4) * 0.025,
  };
}
