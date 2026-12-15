import { settleIndex, sketchSquare, tornPolygon } from "./slider-math";

test("torn edges: same seed, same wobble; a new seed, a new one", () => {
  expect(tornPolygon(3)).toBe(tornPolygon(3));
  expect(tornPolygon(3)).not.toBe(tornPolygon(4));
  expect(tornPolygon(3).startsWith("polygon(")).toBe(true);
  // 4 sides × 7 points
  expect(tornPolygon(3).split(",").length).toBe(28);
});

test("torn edges stay inside the card", () => {
  const nums = tornPolygon(9, 7, 1.6).match(/[\d.]+(?=%)/g)!.map(Number);
  for (const n of nums) {
    expect(n).toBeGreaterThanOrEqual(0);
    expect(n).toBeLessThanOrEqual(100);
  }
});

test("after a drag it settles on the nearest card", () => {
  expect(settleIndex(2, -300, 0, 280, 5)).toBe(3); // dragged left one card
  expect(settleIndex(2, 600, 0, 280, 5)).toBe(0); // two cards right
  expect(settleIndex(0, 500, 0, 280, 5)).toBe(0); // can't go past the first
});

test("a quick flick moves one card even when the drag was short", () => {
  expect(settleIndex(2, -40, -1.2, 280, 5)).toBe(3);
  expect(settleIndex(2, 40, 1.2, 280, 5)).toBe(1);
  expect(settleIndex(2, 40, 0.1, 280, 5)).toBe(2);
});

test("the hand-drawn square is a closed four-corner path", () => {
  const d = sketchSquare(1);
  expect(d.startsWith("M")).toBe(true);
  expect(d.endsWith("Z")).toBe(true);
  expect(sketchSquare(1)).not.toBe(sketchSquare(2));
});
