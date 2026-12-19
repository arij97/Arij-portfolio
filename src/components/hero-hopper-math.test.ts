import { HOME_MS, HOP_MAX_MS, HOP_MIN_MS, LAND_MS, hopMs, hopPose, squash, writingMs } from "./hero-hopper-math";

const row = Array.from({ length: 9 }, (_, i) => ({ x: 40 + i * 120, y: 210 }));
const second = Array.from({ length: 8 }, (_, i) => ({ x: 40 + i * 130, y: 380 }));

test("a hop between neighbouring letters is quick, and the long hop across the line break takes a little longer, within bounds", () => {
  const near = hopMs(row[0]!, row[1]!);
  const far = hopMs(row[8]!, second[0]!);
  expect(near).toBeGreaterThanOrEqual(HOP_MIN_MS);
  expect(far).toBeGreaterThan(near);
  expect(far).toBeLessThanOrEqual(HOP_MAX_MS);
  expect(hopMs({ x: 0, y: 0 }, { x: 5000, y: 0 })).toBe(HOP_MAX_MS);
});

test("it writes the whole headline in under five seconds, so nothing keeps moving (WCAG 2.2.2)", () => {
  const spots = [...row, ...second];
  expect(spots).toHaveLength(17); // (the real headline has 16 letters; 17 is the same order of length)
  const ms = writingMs(spots, { x: -80, y: 100 }, true); // with the last jump into the pattern
  expect(ms).toBeLessThan(5000);
  expect(HOME_MS).toBeGreaterThan(HOP_MAX_MS); // the jump into the pattern is the long one
  expect(ms).toBeGreaterThan(2500); // long enough to read as someone writing
});

test("a hop leaves one letter and lands on the next, in an arc that is highest in the middle", () => {
  const a = row[0]!;
  const b = second[0]!;
  expect(hopPose(a, b, 0, 60)).toMatchObject({ x: 40, y: 210, turn: 0 });
  const end = hopPose(a, b, 1, 60);
  expect(end.x).toBeCloseTo(b.x, 5);
  expect(end.y).toBeCloseTo(b.y, 5);
  expect(end.turn).toBeCloseTo(Math.PI / 2, 5);
  const mid = hopPose(row[0]!, row[1]!, 0.5, 60);
  expect(mid.y).toBeLessThan(210 - 50); // up in the air
});

test("it squashes a little on landing and is square again after", () => {
  expect(squash(0)).toEqual({ sx: 1, sy: 1 });
  expect(squash(1).sx).toBeCloseTo(1, 5);
  expect(squash(0.5).sx).toBeGreaterThan(1);
  expect(squash(0.5).sy).toBeLessThan(1);
  expect(LAND_MS).toBeLessThan(HOP_MIN_MS);
});
