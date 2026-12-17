import { along, beadSpots, followTrail, makeDendrites, pathLength, polar } from "./neuron-math";

test("six dendrites spread all round the soma, each with one or two forks; the same every visit", () => {
  const d = makeDendrites();
  expect(d).toHaveLength(6);
  expect(makeDendrites()).toEqual(d);
  for (const den of d) {
    expect(den.length).toBeGreaterThanOrEqual(15);
    expect(den.length).toBeLessThanOrEqual(25);
    expect(den.branches.length).toBeGreaterThanOrEqual(1);
    expect(den.branches.length).toBeLessThanOrEqual(2);
  }
  // spread: no two neighbours closer than a quarter turn apart less the wobble
  const angles = d.map((x) => x.angle);
  for (let i = 1; i < angles.length; i++) expect(angles[i]! - angles[i - 1]!).toBeGreaterThan(0.4);
});

test("polar points and polyline maths", () => {
  const p = polar({ x: 10, y: 10 }, 0, 5);
  expect(p.x).toBeCloseTo(15);
  expect(p.y).toBeCloseTo(10);
  const line = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
  expect(pathLength(line)).toBe(20);
  expect(along(line, 5).p).toEqual({ x: 5, y: 0 });
  expect(along(line, 15).p).toEqual({ x: 10, y: 5 });
  expect(along(line, 99).p).toEqual({ x: 10, y: 10 }); // clamped to the tip
});

test("myelin beads sit along the axon, clear of the soma and the tip; none on a short one", () => {
  expect(beadSpots(100)).toEqual([14, 34, 54, 74]);
  expect(beadSpots(20)).toEqual([]);
});

test("the axon follows the pointer and draws back in when it stops", () => {
  let trail = Array.from({ length: 10 }, (_, i) => ({ x: -i * 10, y: 0 }));
  const head = { x: 0, y: 0 };
  const before = pathLength(trail);
  for (let k = 0; k < 120; k++) trail = followTrail(trail, head, 0.35);
  expect(trail[0]).toEqual(head);
  expect(pathLength(trail)).toBeLessThan(before * 0.01); // gathered at the soma
});
