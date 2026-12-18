import { blends, cloudPoints, cubePoints, growNetwork, heroScroll, networkPoints, orbit, spherePoints } from "./neural-math";

const len = (p: number[]) => Math.hypot(p[0]!, p[1]!, p[2]!);

test("the sphere: every point on its surface", () => {
  const pts = spherePoints(500, 100);
  expect(pts).toHaveLength(500);
  for (const p of pts) expect(len(p)).toBeCloseTo(100, 5);
});

test("the cloud is wide and the same every visit", () => {
  const a = cloudPoints(300, 100);
  expect(cloudPoints(300, 100)).toEqual(a);
  expect(Math.max(...a.map((p) => Math.abs(p[0]!)))).toBeGreaterThan(150);
});

test("the network: fourteen cell bodies inside the sphere, branches, the same every visit", () => {
  const net = growNetwork(100);
  expect(net.somas).toHaveLength(14);
  expect(net.segments.length).toBeGreaterThan(14 * 4 * 4);
  for (const s of net.somas) expect(len(s)).toBeLessThanOrEqual(85);
  expect(growNetwork(100)).toEqual(net);
});

test("network particles sit on the branches and knot on the cell bodies, staying near the sphere", () => {
  const net = growNetwork(100);
  const pts = networkPoints(net, 2000, 100);
  expect(pts).toHaveLength(2000);
  expect(Math.max(...pts.map(len))).toBeLessThan(200);
});

test("the cube: a third of the particles draw the logo on the front face, the rest on the cube", () => {
  const logo: [number, number][] = [
    [0, 0],
    [0.5, 0.5],
  ];
  const pts = cubePoints(900, 50, logo);
  expect(pts).toHaveLength(900);
  const front = pts.slice(0, 306);
  for (const p of front) expect(p[2]).toBe(50);
  for (const p of pts) expect(Math.max(...p.map(Math.abs))).toBeCloseTo(50, 5); // on the surface
  expect(cubePoints(100, 50, [])).toHaveLength(100); // no logo: still a cube
});

test("blends: the intro gathers then grows; the scroll folds; no intro means arrived", () => {
  expect(blends(0, 0, 0)).toEqual({ gather: 0, grow: 0, square: 0, zoom: 0, pixel: 0, fold: 0 });
  const mid = blends(1, 0, 0);
  expect(mid.gather).toBeGreaterThan(0.5);
  expect(mid.grow).toBe(0);
  expect(blends(3.5, 0, 0)).toEqual({ gather: 1, grow: 1, square: 0, zoom: 0, pixel: 0, fold: 0 });
  expect(blends(null, 2, 0)).toEqual({ gather: 1, grow: 1, square: 0, zoom: 0, pixel: 0, fold: 0 });
  // scrolling: the computer turns square, then the camera flies into the screen, which breaks into pixels
  const s = blends(null, 2, 0.2);
  expect(s.square).toBe(1);
  expect(s.zoom).toBeGreaterThan(0);
  expect(s.zoom).toBeLessThan(1);
  expect(s.pixel).toBe(0);
  expect(blends(null, 2, 0.5).pixel).toBe(1);
  expect(blends(null, 2, 1).fold).toBe(1);
  expect(heroScroll(450, 900)).toBe(0.5);
  expect(heroScroll(2000, 900)).toBe(1);
});

test("the glass tags orbit round the network, evenly spaced", () => {
  const a = orbit(0, 3, 0, 100);
  const b = orbit(1, 3, 0, 100);
  expect(Math.hypot(a[0], a[2])).toBeCloseTo(130);
  expect(Math.atan2(b[2], b[0]) - Math.atan2(a[2], a[0])).toBeCloseTo((2 * Math.PI) / 3);
});
