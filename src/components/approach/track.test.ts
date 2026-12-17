import { GAP, floatPose, runProgress, settle } from "./track";

test("the middle card floats highest: upright, full size, in place", () => {
  expect(floatPose(0, 400)).toEqual({ x: 0, y: 0, rotate: 0, scale: 1, lift: 1, z: 10, shown: true });
});

test("the others float in a loose row: out to the side, lower, smaller, slightly tilted", () => {
  const right = floatPose(1, 400);
  const left = floatPose(-1, 400);
  expect(right.x).toBe(400 * 0.92 + GAP); // side by side, with a gap
  expect(left.x).toBe(-right.x);
  expect(right.y).toBeGreaterThan(0);
  expect(left.y).toBe(right.y);
  expect(right.scale).toBeLessThan(1);
  expect(Math.abs(right.rotate)).toBeGreaterThan(0);
  expect(Math.abs(right.rotate)).toBeLessThanOrEqual(2.5); // a slight tilt, never a spin
  expect(right.lift).toBe(0);
  expect(right.z).toBeLessThan(floatPose(0, 400).z);
});

test("cards far along the row aren't shown", () => {
  expect(floatPose(2.3, 400).shown).toBe(true);
  expect(floatPose(2.5, 400).shown).toBe(false);
});

test("scroll maths: progress across the pinned run; it holds on each card, then glides", () => {
  expect(runProgress(0, 3000, 800)).toBe(0);
  expect(runProgress(-1100, 3000, 800)).toBeCloseTo(0.5);
  expect(runProgress(-9000, 3000, 800)).toBe(1);
  expect(settle(2.05)).toBe(2);
  expect(settle(2.5)).toBeCloseTo(2.5);
  expect(settle(2.95)).toBe(3);
});
