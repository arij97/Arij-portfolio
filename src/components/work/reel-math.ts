// Selected work focus reel: pure maths (tested in reel-math.test.ts).

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** 0..1 progress through the pinned run, from its top (px, viewport-relative). */
export function reelProgress(top: number, height: number, viewport: number): number {
  const run = height - viewport;
  return run <= 0 ? 0 : clamp(-top / run, 0, 1);
}

/** Rests on each project for a moment, then glides to the next (x in slide units). */
export function rest(x: number): number {
  const i = Math.floor(x);
  const f = clamp((x - i - 0.2) / 0.6, 0, 1);
  return i + f * f * (3 - 2 * f);
}

/** How far slide k is from the middle, capped: 0 = sharp in the centre, 1.5 = fully soft. */
export function slideDistance(k: number, shown: number): number {
  return Math.min(Math.abs(k - shown), 1.5);
}

/** Page scroll (px) that puts project k in the middle of the reel. */
export function scrollForSlide(
  k: number,
  count: number,
  runTop: number,
  runHeight: number,
  viewport: number,
): number {
  const run = Math.max(0, runHeight - viewport);
  return count <= 1 ? runTop : runTop + (k / (count - 1)) * run;
}

/** Centre (px along the track) for a fractional slide index, between neighbouring slide centres. */
export function centerAt(centers: readonly number[], shown: number): number {
  if (centers.length === 0) return 0;
  const i = Math.max(0, Math.min(centers.length - 1, Math.floor(shown)));
  const next = centers[Math.min(centers.length - 1, i + 1)]!;
  return centers[i]! + (next - centers[i]!) * (shown - i);
}

/** The reverse: which fractional slide index sits at a centre position (slides can differ in width). */
export function indexAt(centers: readonly number[], pos: number): number {
  if (centers.length < 2) return 0;
  if (pos <= centers[0]!) return 0;
  for (let i = 0; i < centers.length - 1; i++) {
    const a = centers[i]!;
    const b = centers[i + 1]!;
    if (pos <= b) return i + (pos - a) / (b - a);
  }
  return centers.length - 1;
}
