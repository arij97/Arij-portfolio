// The hero's thread (hero-thread.tsx), after the one on dakshgajjar.com: a thin line that starts at the top
// left, winds down through the headline weaving behind and in front of the letters, runs along under it,
// loops, wiggles and ends in a mark at the lower right. As pure maths: tested in hero-thread-math.test.ts.
//
// The shapes are measured from that thread at 1440 × 900 (its curves are drawn here as plain cubic
// Béziers), then anchored to this headline: scaled by the screen's width (the headline is sized by it too)
// and moved down or up to where this headline's first line starts.

/** s the thread takes to draw itself, once, after the headline has come into focus */
export const THREAD_START_S = 1.0;
export const THREAD_DRAW_S = 3.6;

export type P = readonly [number, number];
export type Cubic = readonly [P, P, P, P];
export type Layer = "back" | "front";
/** A run of curves on one layer: behind the headline, or in front of it */
export type Piece = { layer: Layer; cubics: readonly Cubic[] };

/** A straight run, as a cubic */
const line = (a: P, b: P): Cubic => [a, [a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3], [a[0] + ((b[0] - a[0]) * 2) / 3, a[1] + ((b[1] - a[1]) * 2) / 3], b];

/** Where the headline starts in the reference thread (its first line's top, px at 1440 wide) */
export const REF_TOP = 207;
export const REF_W = 1440;

/** The thread, in reference px: behind, in front, behind, in front… as it threads the letters */
export const REF_PIECES: readonly Piece[] = [
  { layer: "back", cubics: [[[90.72, 86], [124.59, 198.73], [215.67, 249.85], [453.73, 287.83]]] },
  {
    layer: "front",
    cubics: [
      [[453.73, 287.83], [464.44, 289.53], [487.41, 295.13], [466.68, 314.12]],
      [[466.68, 314.12], [457.56, 322.47], [444.3, 330.99], [427.5, 339.7]],
    ],
  },
  { layer: "back", cubics: [[[427.5, 339.7], [371.76, 368.58], [277.12, 399.52], [165.86, 433.23]]] },
  { layer: "front", cubics: [[[165.86, 433.23], [142.97, 440.17], [119.38, 447.22], [95.28, 454.4]]] },
  { layer: "back", cubics: [[[95.28, 454.4], [52.31, 467.2], [27.78, 496.24], [27.78, 522.08]]] },
  {
    layer: "front",
    cubics: [[[27.78, 522.08], [27.78, 547.93], [52.31, 570.57], [107.44, 570.57]], line([107.44, 570.57], [944.08, 570.57])],
  },
  { layer: "back", cubics: [[[944.08, 570.57], [1131.17, 570.57], [1173.22, 558.16], [1161.62, 637.03]]] },
  { layer: "front", cubics: [[[1161.62, 637.03], [1150.02, 715.9], [993.11, 714.44], [1012.43, 639.95]]] },
  {
    layer: "back",
    cubics: [
      [[1012.43, 639.95], [1012.43, 623.89], [1086.21, 619.5], [1086.21, 642.87]],
      line([1086.21, 642.87], [1086.21, 721.75]),
      [[1086.21, 721.75], [1080.37, 733.43], [1097.9, 736.35], [1080.37, 745.12]],
      [[1080.37, 745.12], [1062.84, 753.89], [1087.68, 761.18], [1067.23, 768.49]],
      [[1067.23, 768.49], [1046.78, 775.8], [1068.69, 784.55], [1052.62, 796.24]],
    ],
  },
];

/** Where the headline is, in px: only its top is needed (the line shapes scale with the screen's width) */
export type Layout = { w: number; h: number; top: number };

/** A layout for when the headline can't be measured: where it sits on a desktop screen */
export function fallbackLayout(w: number, h: number): Layout {
  return { w, h, top: h * (REF_TOP / 900) };
}

/** The pieces in px for this screen: scaled by width, and moved to where this headline starts */
export function placePieces(l: Layout): Piece[] {
  const s = l.w / REF_W;
  const at = ([x, y]: P): P => [x * s, (y - REF_TOP) * s + l.top];
  return REF_PIECES.map((p) => ({ layer: p.layer, cubics: p.cubics.map((c) => c.map(at) as unknown as Cubic) }));
}

const cubicAt = (c: Cubic, t: number): P => {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const d = 3 * u * t * t;
  const e = t * t * t;
  return [a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]];
};

export type Samples = { pts: P[]; layer: Layer[]; cum: number[]; total: number };

/** The whole thread as points along it (each curve sampled `n` times), the layer each belongs to, and the length up to each */
export function sampleThread(pieces: readonly Piece[], n = 36): Samples {
  const pts: P[] = [];
  const layer: Layer[] = [];
  for (const piece of pieces) {
    for (const c of piece.cubics) {
      for (let i = pts.length && layer.at(-1) === piece.layer ? 1 : 0; i <= n; i++) {
        pts.push(cubicAt(c, i / n));
        layer.push(piece.layer);
      }
    }
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return { pts, layer, cum, total: cum.at(-1) ?? 0 };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** How much of the thread is drawn at time t (s), 0..1: nothing until it starts, then eased, then all of it */
export function drawn(t: number): number {
  const k = clamp01((t - THREAD_START_S) / THREAD_DRAW_S);
  return k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
}
