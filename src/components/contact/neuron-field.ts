// Let's talk background (contact-neurons.tsx): a field of slowly drifting neurons, as pure maths
// (tested in neuron-field.test.ts). px, in the section's own space.

import { rng } from "@/lib/rng";

export type FieldNeuron = {
  x: number;
  y: number;
  vx: number; // px per second: a very slow drift
  vy: number;
  rot: number; // the dendrites' turn, radians
  dendrites: { angle: number; length: number; fork: number }[];
};

/** How many neurons for a section this size: sparse, never crowded (12 to 42) */
export function neuronCount(w: number, h: number): number {
  return Math.max(12, Math.min(42, Math.round((w * h) / 30000)));
}

/** A seeded field of neurons spread over w×h: the same layout on every visit */
export function makeField(w: number, h: number, seed = 11): FieldNeuron[] {
  const r = rng(seed);
  return Array.from({ length: neuronCount(w, h) }, () => {
    const speed = 3 + r() * 5;
    const heading = r() * Math.PI * 2;
    const arms = 4 + Math.round(r() * 2);
    return {
      x: r() * w,
      y: r() * h,
      vx: Math.cos(heading) * speed,
      vy: Math.sin(heading) * speed,
      rot: r() * Math.PI * 2,
      dendrites: Array.from({ length: arms }, (_, i) => ({
        angle: (i / arms) * Math.PI * 2 + (r() - 0.5) * 0.7,
        length: 8 + r() * 10,
        fork: (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.4),
      })),
    };
  });
}

/** Drift every neuron by dt seconds; one leaving an edge comes back in at the opposite one */
export function drift(field: FieldNeuron[], dt: number, w: number, h: number, margin = 30): void {
  for (const n of field) {
    n.x += n.vx * dt;
    n.y += n.vy * dt;
    if (n.x < -margin) n.x += w + margin * 2;
    if (n.x > w + margin) n.x -= w + margin * 2;
    if (n.y < -margin) n.y += h + margin * 2;
    if (n.y > h + margin) n.y -= h + margin * 2;
  }
}

/** Pairs of neurons close enough to be linked (an axon between them), each pair once */
export function links(field: readonly FieldNeuron[], reach: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < field.length; i++)
    for (let j = i + 1; j < field.length; j++)
      if (Math.hypot(field[i]!.x - field[j]!.x, field[i]!.y - field[j]!.y) < reach) out.push([i, j]);
  return out;
}

/** How strongly a link shows: full when close, fading out as the pair drifts apart */
export function linkAlpha(d: number, reach: number): number {
  return Math.max(0, Math.min(1, 1 - d / reach));
}

/** The neuron nearest to (x, y) within `within` px, or -1 */
export function nearest(field: readonly FieldNeuron[], x: number, y: number, within: number): number {
  let best = -1;
  let bestD = within;
  field.forEach((n, i) => {
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}
