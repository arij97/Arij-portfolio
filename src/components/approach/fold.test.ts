import { FOLD_S, foldVars, reveal, stepClock } from "./fold";

test("folded: the cover lies on the card, one leaf wide, all sharp", () => {
  expect(foldVars(0)).toEqual({ turn: 180, spread: 0, night: 0, blurCover: 0, blurInside: 0, hingeK: 1, state: "folded" });
});

test("open: the leaf lands flat on the left, two leaves wide, the inside turned violet", () => {
  expect(foldVars(1)).toEqual({ turn: 0, spread: 1, night: 1, blurCover: 0, blurInside: 0, hingeK: 0, state: "open" });
});

test("half way the leaf stands upright: the cover at its blurriest, the card not yet wider", () => {
  const m = foldVars(0.5);
  expect(m.turn).toBe(90);
  expect(m.blurCover).toBe(1);
  expect(m.spread).toBe(0);
  expect(m.night).toBe(0.5);
  expect(m.state).toBe("moving");
  // the inside clears sooner than the cover at the same angle
  expect(foldVars(0.7).blurInside).toBeLessThan(foldVars(0.7).blurCover);
});

test("the proof rows rise in one after another, from 1.08 s, all in by the end", () => {
  expect(reveal(1.0 / FOLD_S, 0)).toBe(0);
  expect(reveal(1.2 / FOLD_S, 0)).toBeGreaterThan(reveal(1.2 / FOLD_S, 1));
  expect([0, 1, 2].map((k) => reveal(1, k))).toEqual([1, 1, 1]);
});

test("the clock runs both ways at the same pace, and turns round mid-way", () => {
  let t = 0;
  for (let i = 0; i < 45; i++) t = stepClock(t, true, 1 / 60);
  expect(t).toBeCloseTo(0.5);
  for (let i = 0; i < 45; i++) t = stepClock(t, false, 1 / 60);
  expect(t).toBeCloseTo(0);
  expect(stepClock(1, true, 1)).toBe(1);
});
