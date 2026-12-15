import { pathPoint } from "./work-path";

const corners = [
  { x: 0, y: 100 },
  { x: 800, y: 600 },
  { x: 0, y: 1100 },
];

test("before the first project the square waits on its corner; after the last, on the last", () => {
  expect(pathPoint(corners, 0)).toEqual({ x: 0, y: 100, index: 0 });
  expect(pathPoint(corners, 5000)).toEqual({ x: 0, y: 1100, index: 2 });
});

test("lands exactly on each corner", () => {
  expect(pathPoint(corners, 600)).toMatchObject({ x: 800, y: 600, index: 1 });
});

test("with a hold, it stays put at each end of a stretch", () => {
  expect(pathPoint(corners, 200, 0.35)).toMatchObject({ x: 0, y: 100 });
  expect(pathPoint(corners, 520, 0.35)).toMatchObject({ x: 800, y: 600 });
});

test("along a straight edge (same x) it simply follows the scroll", () => {
  const edge = [
    { x: 0, y: 0 },
    { x: 0, y: 500 },
  ];
  expect(pathPoint(edge, 240)).toMatchObject({ x: 0, y: 240 });
});

test("between projects it glides down and eases across (a soft S)", () => {
  const mid = pathPoint(corners, 350);
  expect(mid.y).toBeCloseTo(350);
  expect(mid.x).toBeCloseTo(400);
  const early = pathPoint(corners, 300);
  expect(early.x).toBeLessThan(400 - (350 - early.y)); // across lags behind down: an S, not a diagonal
});

test("the project in focus is the nearest corner", () => {
  expect(pathPoint(corners, 340).index).toBe(0);
  expect(pathPoint(corners, 360).index).toBe(1);
  expect(pathPoint(corners, 900).index).toBe(2);
});

test("no projects: stays put", () => {
  expect(pathPoint([], 300)).toEqual({ x: 0, y: 0, index: 0 });
});
