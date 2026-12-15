import { TAGS } from "./keychain-data";
import { dragAngle, dropOffset, isSettled, pointerKick, stepFlip, stepSwing, type Swing } from "./swing";

const run = (s: Swing, seconds: number, length = 200, damping = 1.6) => {
  for (let t = 0; t < seconds; t += 1 / 60) s = stepSwing(s, 1 / 60, length, damping);
  return s;
};

test("a tag pushed aside swings back through the middle, then settles: nothing keeps moving", () => {
  const start = { a: 0.6, v: 0 };
  const soon = run(start, 0.25);
  expect(Math.abs(soon.a)).toBeLessThan(0.6);
  const later = run(start, 8);
  expect(isSettled(later)).toBe(true);
});

test("at rest it stays at rest", () => {
  expect(run({ a: 0, v: 0 }, 2)).toEqual({ a: 0, v: 0 });
});

test("a long frame stays stable (sub-stepped)", () => {
  const s = stepSwing({ a: 0.5, v: 0 }, 0.5, 200, 1.6);
  expect(Math.abs(s.a)).toBeLessThan(1);
  expect(Number.isFinite(s.v)).toBe(true);
});

test("a passing pointer: a stronger kick the closer and faster it passes; none out of reach", () => {
  expect(pointerKick(1400, 0, 200)).toBeCloseTo(1.8);
  expect(pointerKick(-1400, 0, 200)).toBeCloseTo(-1.8);
  expect(Math.abs(pointerKick(700, 100, 200))).toBeLessThan(pointerKick(1400, 0, 200));
  expect(pointerKick(1400, 250, 200)).toBe(0);
  expect(pointerKick(99999, 0, 200)).toBeCloseTo(1.8); // never wild
});

test("the drop-in falls from above, overshoots a little and settles at rest", () => {
  expect(dropOffset(0)).toBe(420);
  expect(Math.abs(dropOffset(2))).toBeLessThan(1);
  const dips = [0.2, 0.3, 0.4, 0.5].map((t) => dropOffset(t));
  expect(Math.min(...dips)).toBeLessThan(0); // overshoots below rest
});

test("a flip eases all the way over, and back", () => {
  let p = 0;
  for (let i = 0; i < 120; i++) p = stepFlip(p, 1, 1 / 60);
  expect(p).toBe(1);
  for (let i = 0; i < 120; i++) p = stepFlip(p, 0, 1 / 60);
  expect(p).toBe(0);
});

test("a dragged tag hangs towards the pointer, within ±70°", () => {
  expect(dragAngle(0, 0, 0, 100)).toBe(0);
  expect(dragAngle(0, 0, 100, 100)).toBeCloseTo(Math.PI / 4);
  expect(dragAngle(0, 0, -100, 100)).toBeCloseTo(-Math.PI / 4);
  expect(dragAngle(0, 0, 1000, 1)).toBeCloseTo(1.2);
});

test("five tags, each with words on both faces", () => {
  expect(TAGS).toHaveLength(5);
  for (const t of TAGS) {
    expect(t.front.length).toBeGreaterThan(0);
    expect(t.back.length).toBeGreaterThan(0);
  }
});
