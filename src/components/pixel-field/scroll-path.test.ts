import { pathCells, type PathLayout } from "./scroll-path-math";

// Document coordinates (px). Spine in the left margin, one branch along a card's top border.
const layout: PathLayout = {
  cell: 28,
  spineX: 0,
  startY: 1000,
  endY: 2000,
  stops: [{ y: 1400, right: 700 }],
};

const spine = (cells: ReturnType<typeof pathCells>) => cells.filter((c) => c.x === layout.spineX);
const branch = (cells: ReturnType<typeof pathCells>) => cells.filter((c) => c.x !== layout.spineX);

test("the spine runs unbroken from start to end, one cell under the next", () => {
  const s = spine(pathCells(layout, 0));
  expect(s[0].y).toBe(1000);
  expect(s.at(-1)!.y + layout.cell).toBeGreaterThanOrEqual(2000);
  for (let i = 1; i < s.length; i++) expect(s[i].y - s[i - 1].y).toBe(layout.cell);
});

test("the spine stays inside the left margin (never over text)", () => {
  for (const c of spine(pathCells(layout, 0))) expect(c.x + layout.cell).toBeLessThanOrEqual(28);
});

test("each branch runs along its card's top border, centred on the line, out to the card's right edge", () => {
  const b = branch(pathCells(layout, 0));
  expect(b.length).toBeGreaterThan(0);
  for (const c of b) expect(c.y).toBe(1400 - layout.cell / 2);
  expect(b.at(-1)!.x + layout.cell).toBeGreaterThanOrEqual(700);
  expect(b[0].x).toBe(layout.cell); // starts right after the spine: linked, no gap
});

test("blur to focus: behind the reading point is in focus, ahead is blurred, with one bright head", () => {
  const cells = pathCells(layout, 1200);
  const s = spine(cells);
  expect(s.filter((c) => c.y + layout.cell <= 1200).every((c) => c.state === "focus")).toBe(true);
  expect(s.filter((c) => c.y > 1200).every((c) => c.state === "blur")).toBe(true);
  expect(cells.filter((c) => c.state === "head")).toHaveLength(1);
});

test("a branch comes into focus left to right once the reading point passes it", () => {
  const before = branch(pathCells(layout, 1300));
  expect(before.every((c) => c.state === "blur")).toBe(true);
  const partway = branch(pathCells(layout, 1500));
  const focused = partway.filter((c) => c.state === "focus").map((c) => c.x);
  const blurred = partway.filter((c) => c.state === "blur").map((c) => c.x);
  expect(focused.length).toBeGreaterThan(0);
  expect(blurred.length).toBeGreaterThan(0);
  expect(Math.max(...focused)).toBeLessThan(Math.min(...blurred));
  const done = branch(pathCells(layout, 5000));
  expect(done.every((c) => c.state === "focus")).toBe(true);
});

test("reading point past the end: the whole path is in focus, no head", () => {
  const cells = pathCells(layout, Infinity);
  expect(cells.every((c) => c.state === "focus")).toBe(true);
});

test("a stop outside the spine's range adds no branch", () => {
  const cells = pathCells({ ...layout, stops: [{ y: 5000, right: 700 }] }, 0);
  expect(branch(cells)).toHaveLength(0);
});
