// Math for the hero's pixel field: an ordered-dither gradient of #ff3b12 squares.

const BAYER_4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** 4×4 ordered-dither threshold for a grid cell, in [0, 1). */
export function bayer(x: number, y: number): number {
  return BAYER_4[y % 4][x % 4] / 16;
}

export type Anchor = "bottom-right" | "top-right" | "right";

/**
 * 0..1 shade at a normalized position (0..1 across, 0..1 down) in the field:
 * 1 at the anchor corner, fading to 0 at the opposite corner.
 */
export function shade(nx: number, ny: number, anchor: Anchor): number {
  if (anchor === "right") {
    // Glow centered on the right edge, a little below the middle; fades out on every side.
    const d = Math.hypot(1 - nx, (ny - 0.6) * 1.8);
    return Math.max(0, 1 - d) ** 1.6;
  }
  const dy = anchor === "bottom-right" ? 1 - ny : ny;
  const d = Math.hypot(1 - nx, dy) / Math.SQRT2;
  return Math.max(0, 1 - d) ** 1.6;
}

/**
 * Pixel opacity: off unless shade (+ cursor boost) clears the dither threshold,
 * then brighter the stronger it is.
 */
export function pixelAlpha(s: number, threshold: number, boost: number): number {
  const v = Math.min(1, s + boost * 0.6);
  if (v <= threshold) return 0;
  return Math.min(1, 0.25 + 0.75 * v);
}

export type Cell = [number, number];

/**
 * Grid cells from a to b, stepping one axis at a time, so consecutive cells
 * always share an edge: the cursor trail reads as one linked shape, never loose dots.
 */
export function cellsBetween([ax, ay]: Cell, [bx, by]: Cell): Cell[] {
  const dx = Math.abs(bx - ax);
  const dy = Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1;
  const sy = ay < by ? 1 : -1;
  let err = dx - dy;
  let x = ax;
  let y = ay;
  const out: Cell[] = [[x, y]];
  while (x !== bx || y !== by) {
    if (2 * err > -dy) {
      err -= dy;
      x += sx;
    } else {
      err += dx;
      y += sy;
    }
    out.push([x, y]);
  }
  return out;
}

/** Opacity of a trail cell `age` ms after it lit up: 1 at birth, 0 after `life` ms. */
export function trailAlpha(age: number, life: number): number {
  return age >= life ? 0 : (1 - age / life) ** 1.5;
}
