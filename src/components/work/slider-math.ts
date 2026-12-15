// Stop-motion project slider (work-slider.tsx): pure maths.
import { rng } from "@/lib/rng";

/**
 * A torn-paper edge as a CSS polygon: points walk around the rectangle, each nudged in or out by
 * up to `amp` percent. A new seed gives a new wobble (redrawn a few times a second while moving).
 */
export function tornPolygon(seed: number, perSide = 7, amp = 1.6): string {
  const r = rng(seed);
  const j = () => (r() - 0.5) * 2 * amp;
  const pts: string[] = [];
  const step = 100 / perSide;
  for (let i = 0; i < perSide; i++) pts.push(`${(i * step).toFixed(1)}% ${Math.max(0, j()).toFixed(1)}%`);
  for (let i = 0; i < perSide; i++) pts.push(`${(100 - Math.max(0, j())).toFixed(1)}% ${(i * step).toFixed(1)}%`);
  for (let i = 0; i < perSide; i++) pts.push(`${(100 - i * step).toFixed(1)}% ${(100 - Math.max(0, j())).toFixed(1)}%`);
  for (let i = 0; i < perSide; i++) pts.push(`${Math.max(0, j()).toFixed(1)}% ${(100 - i * step).toFixed(1)}%`);
  return `polygon(${pts.join(", ")})`;
}

/** Where to settle after a drag: the nearest card, nudged one along by a quick flick. */
export function settleIndex(current: number, dragPx: number, velocity: number, cardPx: number, count: number): number {
  let next = current - Math.round(dragPx / Math.max(1, cardPx));
  if (next === current && Math.abs(velocity) > 0.5) next = current - Math.sign(velocity);
  return Math.max(0, Math.min(count - 1, next));
}

/** A hand-drawn square: four corners nudged a little, as an SVG path in a 100×100 box. */
export function sketchSquare(seed: number, amp = 1.4): string {
  const r = rng(seed);
  const j = () => (r() - 0.5) * 2 * amp;
  const c = [
    [0 + j(), 0 + j()],
    [100 + j(), 0 + j()],
    [100 + j(), 100 + j()],
    [0 + j(), 100 + j()],
  ];
  return `M${c[0]![0]} ${c[0]![1]} L${c[1]![0]} ${c[1]![1]} L${c[2]![0]} ${c[2]![1]} L${c[3]![0]} ${c[3]![1]} Z`;
}
