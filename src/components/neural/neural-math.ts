// The hero's neural network (neural-scene.ts), as pure maths: tested in neural-math.test.ts.
// Every particle has four places it can be; the scene blends between them:
//   cloud   scattered wide and out of focus (the intro's blurry start)
//   sphere  a glowing ball (the intro's focus, as FOCUS counts to 100%)
//   network a branching neural structure: cell bodies, dendrites and axons (the hero)
//   cube    a cube of particles with Arij's mark on its front face (scrolling out of the hero)
// Units: R is the network's radius; everything is in the network's own space, origin at its centre.

import { rng } from "@/lib/rng";

export type Vec3 = [number, number, number];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** t² (3 − 2t), clamped: slow in, slow out */
export const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** n points spread evenly over a sphere of radius r (a Fibonacci sphere) */
export function spherePoints(n: number, r: number): Vec3[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const ring = Math.sqrt(1 - y * y);
    const a = i * golden;
    return [Math.cos(a) * ring * r, y * r, Math.sin(a) * ring * r];
  });
}

/** n points scattered in a wide, flat-ish cloud around the sphere (seeded) */
export function cloudPoints(n: number, r: number, seed = 7): Vec3[] {
  const rand = rng(seed);
  return Array.from({ length: n }, () => [(rand() - 0.5) * r * 6, (rand() - 0.5) * r * 3.6, (rand() - 0.5) * r * 3]);
}

export type Network = {
  /** the cell bodies */
  somas: Vec3[];
  /** every branch as a list of line segments [from, to] */
  segments: [Vec3, Vec3][];
};

/**
 * A branching neural structure inside radius ~r: `cells` cell bodies, each growing 4–6 branches as
 * gently curving walks that fork now and then; a few long axons reach from cell to cell. Seeded:
 * the same structure on every visit.
 */
export function growNetwork(r: number, cells = 14, seed = 3): Network {
  const rand = rng(seed);
  const somas: Vec3[] = Array.from({ length: cells }, (_, i) => {
    // the first cell sits at the centre; the rest round it, inside the sphere
    if (i === 0) return [0, 0, 0];
    const u = rand() * 2 - 1;
    const a = rand() * Math.PI * 2;
    const d = r * (0.35 + rand() * 0.45);
    const s = Math.sqrt(1 - u * u);
    return [Math.cos(a) * s * d, u * d * 0.8, Math.sin(a) * s * d];
  });
  const segments: [Vec3, Vec3][] = [];
  const step = r * 0.07;
  const walk = (from: Vec3, dir: Vec3, steps: number, depth: number) => {
    let p = from;
    let d = dir;
    for (let k = 0; k < steps; k++) {
      // bend a little each step
      d = norm([d[0] + (rand() - 0.5) * 0.6, d[1] + (rand() - 0.5) * 0.6, d[2] + (rand() - 0.5) * 0.6]);
      const len = step * (1 - k / (steps * 1.6));
      const q: Vec3 = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
      segments.push([p, q]);
      p = q;
      if (depth < 2 && rand() < 0.22) walk(p, norm([d[0] + rand() - 0.5, d[1] + rand() - 0.5, d[2] + rand() - 0.5]), steps - k - 1, depth + 1);
    }
  };
  for (const s of somas) {
    const arms = 4 + Math.floor(rand() * 3);
    for (let k = 0; k < arms; k++) walk(s, norm([rand() - 0.5, rand() - 0.5, rand() - 0.5]), 5 + Math.floor(rand() * 4), 0);
  }
  // long axons: each cell to one of its near neighbours, a gentle arc
  somas.forEach((a, i) => {
    let best = -1;
    let bestD = Infinity;
    somas.forEach((b, j) => {
      const dd = dist(a, b);
      if (j !== i && dd < bestD && dd > r * 0.2) {
        bestD = dd;
        best = j;
      }
    });
    if (best < 0) return;
    const b = somas[best]!;
    const mid: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + r * 0.12, (a[2] + b[2]) / 2];
    const pts = 8;
    let prev = a;
    for (let k = 1; k <= pts; k++) {
      const t = k / pts;
      const q = bezier(a, mid, b, t);
      segments.push([prev, q]);
      prev = q;
    }
  });
  return { somas, segments };
}

/**
 * n particles placed on a network: most along its branches (evenly by length), the rest clustered
 * on the cell bodies, so each soma reads as a bright knot.
 */
export function networkPoints(net: Network, n: number, r: number, seed = 11): Vec3[] {
  const rand = rng(seed);
  const onSomas = Math.floor(n * 0.22);
  const lengths = net.segments.map(([a, b]) => dist(a, b));
  const total = lengths.reduce((s, l) => s + l, 0) || 1;
  const out: Vec3[] = [];
  for (let i = 0; i < n - onSomas; i++) {
    // pick a segment by length
    let x = rand() * total;
    let k = 0;
    while (k < lengths.length - 1 && x > lengths[k]!) x -= lengths[k++]!;
    const [a, b] = net.segments[k]!;
    const t = rand();
    const jitter = r * 0.008;
    out.push([
      a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * jitter,
      a[1] + (b[1] - a[1]) * t + (rand() - 0.5) * jitter,
      a[2] + (b[2] - a[2]) * t + (rand() - 0.5) * jitter,
    ]);
  }
  for (let i = 0; i < onSomas; i++) {
    const s = net.somas[i % net.somas.length]!;
    const d = r * 0.035 * Math.cbrt(rand());
    const [u, v, w] = norm([rand() - 0.5, rand() - 0.5, rand() - 0.5]);
    out.push([s[0] + u * d, s[1] + v * d, s[2] + w * d]);
  }
  return out;
}

/**
 * n particles on a cube of half-size s: `logo` (points in -1..1 on the front face, from Arij's mark)
 * fill the front face first, about a third of the particles; the rest sit on the cube's edges and
 * faces, more on the edges so the cube reads clearly.
 */
export function cubePoints(n: number, s: number, logo: readonly [number, number][], seed = 5): Vec3[] {
  const rand = rng(seed);
  const out: Vec3[] = [];
  const onLogo = logo.length ? Math.floor(n * 0.34) : 0;
  for (let i = 0; i < onLogo; i++) {
    const [x, y] = logo[Math.floor(rand() * logo.length)]!;
    out.push([x * s * 0.72, y * s * 0.72, s]);
  }
  while (out.length < n) {
    const edge = rand() < 0.45;
    const c = () => (rand() < 0.5 ? -s : s);
    const f = () => (rand() * 2 - 1) * s;
    if (edge) {
      // on one of the 12 edges: two coordinates at ±s, one free
      const free = Math.floor(rand() * 3);
      const p: Vec3 = [c(), c(), c()];
      p[free] = f();
      out.push(p);
    } else {
      // on one of the 6 faces: one coordinate at ±s
      const fixed = Math.floor(rand() * 3);
      const p: Vec3 = [f(), f(), f()];
      p[fixed] = c();
      // the front face's middle belongs to the logo: keep it clear
      if (fixed === 2 && p[2] > 0 && Math.abs(p[0]) < s * 0.8 && Math.abs(p[1]) < s * 0.8) continue;
      out.push(p);
    }
  }
  return out;
}

/**
 * The scene's three blends, from the intro's clock and the scroll.
 *  gather  0..1 cloud → sphere (the intro's FOCUS)
 *  grow    0..1 sphere → network
 *  square  0..1 the computer turning square to the camera (the first stretch of the scroll)
 *  zoom    0..1 flying straight into its screen
 *  pixel   0..1 the picture breaking into big pixels
 *  fold    0..1 network → cube (scrolling out of the hero)
 * `intro` is seconds since the intro started (null when there was no intro: everything has
 * arrived); `arrived` is seconds since the page could show the network without an intro.
 */
export function blends(intro: number | null, arrived: number, scroll: number) {
  const t = intro ?? arrived + 1.4;
  return {
    gather: smooth(t / 1.4),
    grow: smooth((t - 1.2) / 1.8),
    square: smooth((scroll - 0.02) / 0.16),
    zoom: smooth((scroll - 0.1) / 0.32),
    pixel: smooth((scroll - 0.28) / 0.2),
    fold: smooth((scroll - 0.4) / 0.4),
  };
}

/** 0..1 how far the hero has scrolled out of view (0 at the top, 1 when its bottom leaves) */
export function heroScroll(scrollY: number, heroHeight: number): number {
  return heroHeight > 0 ? clamp01(scrollY / heroHeight) : 0;
}

/** Where each glass tag orbits at time t (s): angle round the network and a slow bob, k of n */
export function orbit(k: number, n: number, t: number, r: number): Vec3 {
  const a = t * 0.22 + (k / n) * Math.PI * 2;
  return [Math.cos(a) * r * 1.3, Math.sin(t * 0.5 + k) * r * 0.18 + (k - (n - 1) / 2) * r * 0.22, Math.sin(a) * r * 1.3];
}

function norm(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function dist(a: Vec3, b: Vec3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
function bezier(a: Vec3, m: Vec3, b: Vec3, t: number): Vec3 {
  const u = 1 - t;
  return [0, 1, 2].map((i) => u * u * a[i]! + 2 * u * t * m[i]! + t * t * b[i]!) as Vec3;
}
