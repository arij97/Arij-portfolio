/** Where everything is in the hero's room. Pure maths; room-scene.ts draws it. */

/** The camera's vertical field of view, degrees */
export const FOV = 40;
/** Half the view's height, at a distance of 1 */
const D = Math.tan((FOV / 2) * (Math.PI / 180));
/** Arij, sitting: her size, the middle of her and her face, in the scene's units */
export const SITTER = { w: 1.95, h: 2.84, y: -0.06, face: 0.86 };

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** The screen: its size, where the header ends and where the words start (px from the top) */
export type View = { w: number; h: number; top: number; words: number };
export const isWide = (v: Pick<View, "w" | "h">) => v.w / v.h > 1.2;

/** Where the camera rests at the end: on a tall screen, Arij fits between the header and the words */
export function endCamera(v: View) {
  if (isWide(v)) return { x: -1.35, y: 0.1, z: 5.5 };
  const room = Math.max(120, v.words - v.top - 16);
  const z = Math.max(5, (SITTER.h * v.h) / (room * 2 * D));
  const middle = (v.top + v.words) / 2 / v.h; // 0 top, 1 bottom
  return { x: 0, y: SITTER.y + (middle - 0.5) * 2 * D * z, z };
}
