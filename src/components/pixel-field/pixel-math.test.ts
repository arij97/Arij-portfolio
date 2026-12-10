import { bayer, cellsBetween, pixelAlpha, shade, trailAlpha } from "./pixel-math";

describe("bayer threshold (4×4 ordered dither)", () => {
  test("16 distinct thresholds in [0, 1)", () => {
    const values = new Set<number>();
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) values.add(bayer(x, y));
    expect(values.size).toBe(16);
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  test("repeats every 4 cells", () => expect(bayer(5, 6)).toBe(bayer(1, 2)));
});

describe("shade: strongest at the anchor corner, fading away from it", () => {
  test("1 at the bottom-right corner, 0 at the far top-left", () => {
    expect(shade(1, 1, "bottom-right")).toBeCloseTo(1);
    expect(shade(0, 0, "bottom-right")).toBe(0);
  });
  test("top-right anchor for phones", () => {
    expect(shade(1, 0, "top-right")).toBeCloseTo(1);
    expect(shade(0, 1, "top-right")).toBe(0);
  });
  test("right anchor: brightest on the right edge, fading out at top and bottom (no hard edge)", () => {
    expect(shade(1, 0.6, "right")).toBeCloseTo(1);
    expect(shade(1, 0, "right")).toBeLessThan(0.25);
    expect(shade(1, 1, "right")).toBeLessThan(0.25);
    expect(shade(0, 0.6, "right")).toBe(0);
  });
  test("decreases moving away from the corner", () => {
    expect(shade(0.9, 0.9, "bottom-right")).toBeGreaterThan(shade(0.6, 0.6, "bottom-right"));
  });
});

describe("pixelAlpha: dithered on/off plus brightness", () => {
  test("off when the shade is below the dither threshold", () =>
    expect(pixelAlpha(0.1, 0.5, 0)).toBe(0));
  test("on, and brighter with more shade", () => {
    expect(pixelAlpha(0.6, 0.5, 0)).toBeGreaterThan(0);
    expect(pixelAlpha(0.95, 0.5, 0)).toBeGreaterThan(pixelAlpha(0.6, 0.5, 0));
  });
  test("cursor boost lights pixels that would otherwise be off", () =>
    expect(pixelAlpha(0.1, 0.5, 0.8)).toBeGreaterThan(0));
  test("never above 1", () => expect(pixelAlpha(1, 0, 1)).toBeLessThanOrEqual(1));
});


describe("cellsBetween: the trail is linked, with no gaps between cells", () => {
  test("same cell", () => expect(cellsBetween([2, 3], [2, 3])).toEqual([[2, 3]]));
  test("a straight run includes every cell in between", () =>
    expect(cellsBetween([0, 0], [3, 0])).toEqual([[0, 0], [1, 0], [2, 0], [3, 0]]));
  test("a diagonal jump steps through edge-sharing cells, so blocks stay joined", () => {
    const path = cellsBetween([0, 0], [2, 2]);
    expect(path[0]).toEqual([0, 0]);
    expect(path.at(-1)).toEqual([2, 2]);
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1];
      const [bx, by] = path[i];
      expect(Math.abs(ax - bx) + Math.abs(ay - by)).toBe(1); // shares an edge
    }
  });
});

describe("trailAlpha: newest cell brightest, fading to nothing", () => {
  test("full at birth, half way, gone at the end of its life", () => {
    expect(trailAlpha(0, 900)).toBeCloseTo(1);
    expect(trailAlpha(450, 900)).toBeGreaterThan(0);
    expect(trailAlpha(450, 900)).toBeLessThan(1);
    expect(trailAlpha(900, 900)).toBe(0);
    expect(trailAlpha(2000, 900)).toBe(0);
  });
});
