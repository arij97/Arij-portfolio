/** Where everything is at each point of the hero's scroll. Pure maths; glasses-scene.ts draws it. */

/**
 * One lens, in the glasses' own units, after Arij's own pair: a flat top, two slanted sides out to a point, and a round
 * bottom. `cx`: how far from the middle; `tip`: half its width; `top`: the flat edge's height, `flat` half its width;
 * `r`, `low`: the round bottom's radius and centre; `soft`: how rounded the corners are.
 */
export const LENS = {
  cx: 0.61,
  tip: 0.56,
  top: 0.475,
  flat: 0.247,
  r: 0.45,
  low: -0.076,
  soft: 0.07,
};
const unit = (x: number, y: number) => {
  const l = Math.hypot(x, y);
  return { x: x / l, y: y / l };
};
/** Which way the slanted sides face: above the point, and below it (the line from the point that just touches the round bottom) */
export const UPPER = unit(LENS.top, LENS.tip - LENS.flat);
const below =
  Math.atan2(-LENS.low, LENS.tip) -
  Math.acos(LENS.r / Math.hypot(LENS.tip, LENS.low));
export const LOWER = { x: Math.cos(below), y: Math.sin(below) };

/** How far a point is outside the lens (negative inside). The shader in glasses-model.ts does the same sum. */
export function lensEdge(px: number, py: number) {
  const x = Math.abs(px);
  const y = py - LENS.low;
  const smax = (a: number, b: number) => {
    const h = Math.max(LENS.soft - Math.abs(a - b), 0) / LENS.soft;
    return Math.max(a, b) + h * h * LENS.soft * 0.25;
  };
  const bottom =
    LOWER.x * y - LOWER.y * x > 0
      ? x * LOWER.x + y * LOWER.y - LENS.r
      : Math.hypot(x, y) - LENS.r;
  const side = (x - LENS.tip) * UPPER.x + py * UPPER.y;
  return smax(smax(bottom, side), py - LENS.top);
}

/** The lens's outline, as points all the way round */
export function lensOutline(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    let near = 0;
    let far = 1;
    for (let k = 0; k < 24; k++) {
      const mid = (near + far) / 2;
      if (lensEdge(Math.cos(a) * mid, Math.sin(a) * mid) < 0) near = mid;
      else far = mid;
    }
    return { x: Math.cos(a) * near, y: Math.sin(a) * near };
  });
}

/** The camera's vertical field of view, degrees */
export const FOV = 40;
/** Half the view's height, at a distance of 1 */
const D = Math.tan((FOV / 2) * (Math.PI / 180));
/** Arm's length: how far away the glasses start */
const ARM = 3.3;
/** Arij, sitting: her size, the middle of her and her face, in the scene's units */
export const SITTER = { w: 1.95, h: 2.84, y: -0.06, face: 0.86 };

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before a, 1 after b, eased in between */
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Moves a towards b at the same speed whatever the frame rate */
export const damp = (a: number, b: number, speed: number, dt: number) =>
  mix(a, b, 1 - Math.exp(-speed * dt));

/** The screen: its size, where the header ends and where the words start (px from the top) */
export type View = { w: number; h: number; top: number; words: number };
/** The mouse, −1 to 1 from the middle; `on` fades its pull in and out */
export type Pointer = { x: number; y: number; on: number };

export const isWide = (v: Pick<View, "w" | "h">) => v.w / v.h > 1.2;

/** Where the camera rests at the end: on a tall screen, Arij fits between the header and the words */
export function endCamera(v: View) {
  if (isWide(v)) return { x: -1.35, y: 0.1, z: 5.5 };
  const room = Math.max(120, v.words - v.top - 16);
  const z = Math.max(5, (SITTER.h * v.h) / (room * 2 * D));
  const middle = (v.top + v.words) / 2 / v.h; // 0 top, 1 bottom
  return { x: 0, y: SITTER.y + (middle - 0.5) * 2 * D * z, z };
}

export function frameAt(p: number, v: View, ptr: Pointer) {
  const wide = isWide(v);
  const end = endCamera(v);
  const toEnd = smooth(0.62, 0.9, p);
  const startZ = wide ? 6 : 7.4;
  const startY = 0.24;
  const cam = {
    x: mix(0, end.x, toEnd) + ptr.x * 0.12 * ptr.on,
    y: mix(startY, end.y, toEnd),
    z: mix(startZ, end.z, toEnd),
  };

  // The glasses: at arm's length, then onto your face
  const on = smooth(0.24, 0.74, p);
  const d = ARM * (0.03 / ARM) ** on; // they grow at an even pace, with no rush at the end
  const halfH = ARM * D;
  const halfW = (halfH * v.w) / v.h;
  const scale = Math.min(0.85, (halfW * 2 * 0.9) / 2.7);
  const free = 1 - smooth(0.26, 0.5, p); // how much they still wander off the middle
  // At rest the right lens is on Arij's face; scrolling slides them over the work, then back to the middle
  const slide = smooth(0, 0.2, p);
  const back = smooth(0.14, 0.44, p);
  const faceY = ((SITTER.face - startY) * ARM) / startZ;
  const x =
    mix(
      mix(mix(-LENS.cx * scale, halfW * 0.3, slide), 0, back),
      ptr.x * halfW * 0.65,
      ptr.on * 0.9,
    ) * free;
  const y =
    mix(
      mix(mix(faceY, -0.12 * halfH, slide), 0, back),
      ptr.y * 0.65 * halfH,
      ptr.on * 0.9,
    ) * free;

  return {
    cam,
    glasses: {
      x: cam.x + x,
      y: cam.y + y,
      z: cam.z - d,
      rx: mix(-0.05, 0, on) - ptr.y * 0.08 * free * ptr.on,
      ry: (mix(-0.05, 0, smooth(0, 0.3, p)) + x * 0.05) * free,
      rz: mix(0.025, 0, smooth(0.05, 0.4, p)),
      scale,
      /** The frame fades as it passes your eyes */
      opacity: smooth(0.05, 0.45, d),
    },
    /** How far out of focus the room is outside the lenses: sharp before the frame is gone, so it never goes soft again */
    blur: 0.42 * smooth(0.5, 1.5, d),
    /** The screens that clear away for the words (wide screens) */
    leaving: wide ? 1 - smooth(0.66, 0.8, p) : 1,
    words: smooth(0.74, 0.9, p),
    start: 1 - smooth(0.04, 0.16, p),
  };
}
