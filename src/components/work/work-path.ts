// The focus square's path through Selected work: it travels from one project's corner to the
// next as you scroll. Its height follows the scroll; its sideways move eases in and out between
// corners, so it traces a soft S from one side to the other (no line drawn).

export type Point = { x: number; y: number };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoothstep = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/**
 * Where the square is when the reading line (near the middle of the screen) is at `y`, given the
 * corners it lands on, top to bottom: it sits on a corner while you read that project (so it
 * scrolls with it), then glides down and across to the next. Also says which project is in focus.
 */
export function pathPoint(points: readonly Point[], y: number, hold = 0): Point & { index: number } {
  if (points.length === 0) return { x: 0, y: 0, index: 0 };
  const first = points[0]!;
  const last = points[points.length - 1]!;
  if (y <= first.y) return { ...first, index: 0 };
  if (y >= last.y) return { ...last, index: points.length - 1 };
  let i = 0;
  while (i < points.length - 2 && y > points[i + 1]!.y) i++;
  const a = points[i]!;
  const b = points[i + 1]!;
  const t = (y - a.y) / Math.max(1, b.y - a.y);
  // Optionally it stays put for the first and last `hold` of each stretch, and travels between
  const u = clamp01((t - hold) / (1 - 2 * hold));
  return { x: a.x + (b.x - a.x) * smoothstep(u), y: a.y + (b.y - a.y) * u, index: t < 0.5 ? i : i + 1 };
}
