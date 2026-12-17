// The neuron cursor (cursor-trail.tsx): its shape, as pure maths (tested in neuron-math.test.ts).
// px, in screen space. A soma (cell body) at the pointer, dendrites branching round it, and an axon
// trailing behind along the pointer's recent path, beaded with myelin and ending in small terminals.

import { rng } from "@/lib/rng";

export type Pt = { x: number; y: number };

/** One dendrite: an angle out from the soma, a length, and the sub-branches along it */
export type Dendrite = {
  angle: number;
  length: number;
  bend: number;
  branches: { at: number; angle: number; length: number }[];
};

/** Six dendrites round the soma, evenly spread with a little seeded wobble; each with 1–2 forks */
export function makeDendrites(seed = 3, count = 6): Dendrite[] {
  const r = rng(seed);
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + (r() - 0.5) * 0.6;
    const forks = 1 + Math.round(r());
    return {
      angle,
      length: 15 + r() * 10,
      bend: (r() - 0.5) * 0.6,
      branches: Array.from({ length: forks }, () => ({
        at: 0.45 + r() * 0.35,
        angle: angle + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.4),
        length: 6 + r() * 6,
      })),
    };
  });
}

/** The point at polar (angle, length) from `o` */
export const polar = (o: Pt, angle: number, length: number): Pt => ({
  x: o.x + Math.cos(angle) * length,
  y: o.y + Math.sin(angle) * length,
});

/** Total length of a polyline */
export function pathLength(points: readonly Pt[]): number {
  let L = 0;
  for (let i = 1; i < points.length; i++) L += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  return L;
}

/** The point `d` px along a polyline from its start (clamped to its ends), and the direction there */
export function along(points: readonly Pt[], d: number): { p: Pt; angle: number } {
  if (points.length < 2) return { p: points[0] ?? { x: 0, y: 0 }, angle: 0 };
  let left = Math.max(0, d);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= seg || i === points.length - 1) {
      const t = seg > 0 ? Math.min(1, left / seg) : 0;
      return { p: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, angle: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    left -= seg;
  }
  const a = points[points.length - 2]!;
  const b = points[points.length - 1]!;
  return { p: b, angle: Math.atan2(b.y - a.y, b.x - a.x) };
}

/** Where the myelin beads sit along an axon of length L: every `gap` px, clear of the soma and the tip */
export function beadSpots(L: number, gap = 20, start = 14, end = 10): number[] {
  const spots: number[] = [];
  for (let d = start; d <= L - end; d += gap) spots.push(d);
  return spots;
}

/**
 * The axon's path: the pointer's recent positions, newest first, eased toward the newest each
 * frame. When the pointer stops they all gather at the soma, so the axon draws itself back in.
 */
export function followTrail(trail: Pt[], head: Pt, ease: number): Pt[] {
  const next: Pt[] = [head];
  for (let i = 1; i < trail.length; i++) {
    const prev = next[i - 1]!;
    const cur = trail[i]!;
    next.push({ x: cur.x + (prev.x - cur.x) * ease, y: cur.y + (prev.y - cur.y) * ease });
  }
  return next;
}
