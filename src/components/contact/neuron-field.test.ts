import { drift, linkAlpha, links, makeField, nearest, neuronCount } from "./neuron-field";

test("sparse: a dozen neurons on a phone, never more than 42 on a big screen", () => {
  expect(neuronCount(375, 800)).toBe(12);
  expect(neuronCount(1440, 900)).toBe(42);
  expect(neuronCount(4000, 3000)).toBe(42);
});

test("the same field every visit, spread over the section, drifting slowly", () => {
  const a = makeField(1200, 800);
  expect(makeField(1200, 800)).toEqual(a);
  for (const n of a) {
    expect(n.x).toBeGreaterThanOrEqual(0);
    expect(n.x).toBeLessThanOrEqual(1200);
    expect(Math.hypot(n.vx, n.vy)).toBeLessThanOrEqual(8); // px per second: barely moving
    expect(n.dendrites.length).toBeGreaterThanOrEqual(4);
  }
});

test("a neuron drifting off one edge comes back at the other", () => {
  const f = makeField(400, 400).slice(0, 1);
  f[0]!.x = 425;
  f[0]!.vx = 10;
  f[0]!.vy = 0;
  drift(f, 1, 400, 400);
  expect(f[0]!.x).toBeLessThan(0);
});

test("only close neurons link, and a link fades as they drift apart", () => {
  const f = makeField(400, 400).slice(0, 3);
  Object.assign(f[0]!, { x: 0, y: 0 });
  Object.assign(f[1]!, { x: 50, y: 0 });
  Object.assign(f[2]!, { x: 300, y: 300 });
  expect(links(f, 100)).toEqual([[0, 1]]);
  expect(linkAlpha(0, 100)).toBe(1);
  expect(linkAlpha(50, 100)).toBe(0.5);
  expect(linkAlpha(150, 100)).toBe(0);
  expect(nearest(f, 45, 5, 40)).toBe(1);
  expect(nearest(f, 200, 200, 40)).toBe(-1);
});
