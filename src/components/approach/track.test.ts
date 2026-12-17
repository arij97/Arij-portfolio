import { RADIUS, STEP_DEG, runProgress, settle, wheelPose } from "./track";

test("the middle card is upright, in place and sharp", () => {
  expect(wheelPose(0, 400)).toEqual({ x: 0, y: 0, rotate: 0, z: 10, shown: true });
});

test("neighbours ride the arc: out to the side, a little lower, tilted along the curve", () => {
  const right = wheelPose(1, 400);
  const left = wheelPose(-1, 400);
  expect(right.x).toBeGreaterThan(0);
  expect(left.x).toBe(-right.x);
  expect(right.y).toBeGreaterThan(0); // the arc drops away
  expect(left.y).toBe(right.y);
  expect(right.rotate).toBe(STEP_DEG);
  expect(left.rotate).toBe(-STEP_DEG);
  expect(right).not.toHaveProperty("blur"); // never blurred: every card stays readable
  expect(right.z).toBeLessThan(wheelPose(0, 400).z);
});

test("on a circle: every card is the same distance from the wheel's centre", () => {
  const r = 400 * RADIUS;
  for (const o of [-2, -1, 0.5, 1, 2]) {
    const p = wheelPose(o, 400);
    expect(Math.hypot(p.x, r - p.y)).toBeCloseTo(r, 0);
  }
});

test("cards far round the wheel aren't shown", () => {
  expect(wheelPose(2.3, 400).shown).toBe(true);
  expect(wheelPose(2.5, 400).shown).toBe(false);
});

test("scroll maths: progress across the pinned run; it holds on each card, then glides", () => {
  expect(runProgress(0, 3000, 800)).toBe(0);
  expect(runProgress(-1100, 3000, 800)).toBeCloseTo(0.5);
  expect(runProgress(-9000, 3000, 800)).toBe(1);
  expect(settle(2.05)).toBe(2);
  expect(settle(2.5)).toBeCloseTo(2.5);
  expect(settle(2.95)).toBe(3);
});
