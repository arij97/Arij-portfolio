import { centerAt, indexAt, reelProgress, rest, scrollForSlide, slideDistance } from "./reel-math";

test("progress runs 0 → 1 while the reel is pinned, clamped outside", () => {
  expect(reelProgress(100, 3000, 800)).toBe(0);
  expect(reelProgress(-1100, 3000, 800)).toBeCloseTo(0.5);
  expect(reelProgress(-5000, 3000, 800)).toBe(1);
  expect(reelProgress(0, 500, 800)).toBe(0);
});

test("the reel rests on each project, then glides to the next", () => {
  expect(rest(0)).toBe(0);
  expect(rest(0.1)).toBe(0); // still resting on the first
  expect(rest(0.5)).toBeCloseTo(0.5); // half-way through the glide
  expect(rest(0.9)).toBe(1); // already settled on the next
  expect(rest(3)).toBe(3);
});

test("only the middle project is sharp; neighbours soften, capped", () => {
  expect(slideDistance(2, 2)).toBe(0);
  expect(slideDistance(1, 2)).toBe(1);
  expect(slideDistance(0, 4)).toBe(1.5);
});

test("keyboard: scroll position that brings project k to the middle", () => {
  expect(scrollForSlide(0, 5, 1000, 3000, 800)).toBe(1000);
  expect(scrollForSlide(4, 5, 1000, 3000, 800)).toBe(3200);
  expect(scrollForSlide(2, 5, 1000, 3000, 800)).toBe(2100);
});

test("slides can differ in width: centres interpolate both ways", () => {
  const centers = [300, 1000, 1500];
  expect(centerAt(centers, 0)).toBe(300);
  expect(centerAt(centers, 0.5)).toBe(650);
  expect(centerAt(centers, 2)).toBe(1500);
  expect(indexAt(centers, 650)).toBeCloseTo(0.5);
  expect(indexAt(centers, 1250)).toBeCloseTo(1.5);
  expect(indexAt(centers, 0)).toBe(0);
  expect(indexAt(centers, 9999)).toBe(2);
});
