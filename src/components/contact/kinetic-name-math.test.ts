import { REEL_S, SHAPES, hash, inOutCubic, letterPose, outBack, shapePose } from "./kinetic-name-math";

const N = 16;

test("the reel is short: four seconds", () => {
  expect(REEL_S).toBe(4);
});

test("the easing curves start at 0 and end at 1; outBack overshoots on the way", () => {
  expect(inOutCubic(0)).toBe(0);
  expect(inOutCubic(1)).toBe(1);
  expect(outBack(0)).toBeCloseTo(0, 6);
  expect(outBack(1)).toBeCloseTo(1, 6);
  expect(Math.max(...Array.from({ length: 50 }, (_, k) => outBack(k / 49)))).toBeGreaterThan(1);
});

test("nothing is random: the same numbers for the same letter, different for different letters", () => {
  expect(hash(3, 1)).toBe(hash(3, 1));
  expect(hash(3, 1)).not.toBe(hash(4, 1));
  expect(letterPose(1, 2, N)).toEqual(letterPose(1, 2, N));
});

test("at the start no letter is showing; each flies in after the one before it", () => {
  for (let i = 0; i < N; i++) expect(letterPose(0, i, N).a).toBe(0);
  expect(letterPose(0.5, 0, N).a).toBeGreaterThan(letterPose(0.5, 8, N).a);
  expect(letterPose(0.25, 0, N).dz).toBeLessThan(-2); // still far back
});

test("by 2.4 s every letter has landed, in place", () => {
  for (let i = 0; i < N; i++) {
    const p = letterPose(2.4, i, N);
    expect(p.a).toBe(1);
    expect(Math.abs(p.dx) + Math.abs(p.dy) + Math.abs(p.dz)).toBeLessThan(0.05);
  }
});

test("the end is the finished name: every letter in place, upright, solid", () => {
  for (const t of [4, 4.5, 20]) {
    for (let i = 0; i < N; i++) {
      expect(letterPose(t, i, N)).toMatchObject({ dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0, s: 1, a: 1 });
    }
  }
});

test("a few shapes pop in, then shrink away before the end", () => {
  expect(SHAPES).toBeLessThanOrEqual(6);
  for (let k = 0; k < SHAPES; k++) {
    expect(shapePose(0, k).size).toBeLessThanOrEqual(0.0001);
    expect(shapePose(1, k).size).toBeGreaterThan(0);
    expect(shapePose(3.4, k).size).toBe(0);
    expect(shapePose(REEL_S, k).size).toBe(0);
  }
  const kinds = new Set(Array.from({ length: SHAPES }, (_, k) => shapePose(1, k).kind));
  expect(kinds).toEqual(new Set(["square", "circle"]));
});
