import { runProgress, settle, trackPose } from "./track";

test("the middle card is flat and sharp: no bend, blur or split", () => {
  expect(trackPose(0)).toEqual({ x: 0, turn: 0, scale: 1, stretch: 1, blur: 0, split: 0, z: 10, shown: true });
});

test("neighbours slide off to the sides, turn their outer edge away, stretch, soften and split", () => {
  const right = trackPose(1);
  const left = trackPose(-1);
  expect(right.x).toBeGreaterThan(96); // a little space between cards, pushed out further by the bend
  expect(left.x).toBe(-right.x);
  expect(right.turn).toBeGreaterThan(0);
  expect(left.turn).toBe(-right.turn);
  expect(right.scale).toBeLessThan(1);
  expect(right.stretch).toBeGreaterThan(1);
  expect(right.blur).toBeGreaterThan(0);
  expect(right.split).toBeGreaterThan(0);
  expect(right.z).toBeLessThan(trackPose(0).z);
});

test("the bend grows the further out a card is, and cards far off aren't shown", () => {
  expect(trackPose(0.2).turn).toBe(0); // still flat just off the middle
  expect(trackPose(2).turn).toBeGreaterThan(trackPose(1).turn);
  expect(trackPose(2).shown).toBe(true);
  expect(trackPose(2.4).shown).toBe(false);
});

test("scroll maths: progress across the pinned run; it holds on each card, then glides", () => {
  expect(runProgress(0, 3000, 800)).toBe(0);
  expect(runProgress(-1100, 3000, 800)).toBeCloseTo(0.5);
  expect(runProgress(-9000, 3000, 800)).toBe(1);
  expect(settle(2.05)).toBe(2);
  expect(settle(2.5)).toBeCloseTo(2.5);
  expect(settle(2.95)).toBe(3);
});
