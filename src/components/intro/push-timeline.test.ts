import { INTRO_S, LAND_S, PUSH, pushAt } from "./push-timeline";

test("it is short: under five seconds, and the page is handed over before the end", () => {
  expect(INTRO_S).toBeLessThan(5);
  expect(LAND_S).toBeLessThan(INTRO_S);
});

test("black wall first, then she pushes it right, never back, past the edge of the screen", () => {
  expect(pushAt(0).edge).toBe(0);
  expect(pushAt(PUSH.start).edge).toBe(0);
  let last = 0;
  for (let t = PUSH.start; t <= PUSH.start + PUSH.push; t += 0.05) {
    const e = pushAt(t).edge;
    expect(e).toBeGreaterThanOrEqual(last);
    last = e;
  }
  expect(pushAt(PUSH.start + PUSH.push).edge).toBeCloseTo(PUSH.hand, 1);
  expect(pushAt(LAND_S - 0.01).edge).toBeGreaterThan(1);
});

test("she struggles in the middle: the wall nearly stops while she strains, and stops while she rests", () => {
  const at = (k: number) => PUSH.start + k * PUSH.push;
  const speed = (k: number) => pushAt(at(k + 0.01)).edge - pushAt(at(k)).edge;
  expect(speed(0.15)).toBeGreaterThan(speed(0.38) * 3);
  expect(speed(0.55)).toBeLessThan(speed(0.38));
  expect(speed(0.85)).toBeGreaterThan(speed(0.38) * 3);
  expect(pushAt(at(0.01)).pose[0]).toBeGreaterThan(0.99); // walking up to it
  expect(pushAt(at(0.15)).pose[1]).toBeGreaterThan(0.99); // smiling, only at the start
  expect(pushAt(at(0.35)).pose[2]).toBeGreaterThan(0.99); // straining
  expect(pushAt(at(0.54)).pose[3]).toBeGreaterThan(0.99); // worn out
  expect(pushAt(at(0.85)).pose[2]).toBeGreaterThan(0.99); // pushing as hard as she can
  expect(pushAt(at(0.85)).pose[1]).toBe(0); // and never smiling again
  expect(pushAt(LAND_S - 0.2).pose[4]).toBeGreaterThan(0.99); // jumping
  expect(pushAt(LAND_S - 0.3).hop).toBeGreaterThan(0);
});

test("the five drawings always add up to one (a smooth dissolve, no flash)", () => {
  for (let t = 0; t <= INTRO_S; t += 0.05) {
    const w = pushAt(t).pose;
    expect(w.reduce((x, y) => x + y, 0)).toBeCloseTo(1, 5);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(-1e-9);
  }
});

test("her feet move while the wall does: a stride, and none when she is not walking", () => {
  const at = (k: number) => PUSH.start + k * PUSH.push;
  const strides = new Set<number>();
  for (let k = 0.08; k < 0.2; k += 0.005) strides.add(Math.sign(pushAt(at(k)).stride));
  expect(strides.has(1) && strides.has(-1)).toBe(true);
  expect(pushAt(0).stride).toBe(0);
  expect(pushAt(LAND_S - 0.01).step).toBe(0);
});

test("her name is on show, still, before the screen fades to the page", () => {
  expect(pushAt(LAND_S - 0.01).screen).toBe(1);
  expect(pushAt(INTRO_S).screen).toBeCloseTo(0, 9);
  expect(pushAt(INTRO_S).done).toBe(true);
});
