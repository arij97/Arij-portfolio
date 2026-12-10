import { INTRO_DURATION, introFrame } from "./timeline";

test("starts dark", () =>
  expect(introFrame(0)).toEqual({ outline: 0, edges: 0, floor: 0, name: 0, hint: 0 }));

test("outline fully in at 0.6s, no edges yet", () => {
  const f = introFrame(0.6);
  expect(f.outline).toBe(1);
  expect(f.edges).toBe(0);
});

test("edges light in order", () => {
  expect(introFrame(1.3).edges).toBeCloseTo(1.5, 1);
  expect(introFrame(2.0).edges).toBe(3);
});

test("floor and name fade 2.0 to 2.6", () => {
  expect(introFrame(2.3).name).toBeCloseTo(0.5, 1);
  expect(introFrame(2.6).floor).toBe(1);
});

test("hint appears from 2.6", () => {
  expect(introFrame(2.5).hint).toBe(0);
  expect(introFrame(3.0).hint).toBeGreaterThan(0);
});

test("end state is stable", () =>
  expect(introFrame(99)).toEqual({ outline: 1, edges: 3, floor: 1, name: 1, hint: 1 }));

test("negative time clamps", () => expect(introFrame(-1)).toEqual(introFrame(0)));

test("duration", () => expect(INTRO_DURATION).toBe(2.6));
