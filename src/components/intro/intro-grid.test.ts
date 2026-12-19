import { cardSize, gridLayout, influence, isLabelled, labelAt, LABELS, REVEAL_S, revealFrame } from "./intro-grid";

test("the grid has square cells: 2 columns on a phone, 4 on a tablet, 5 on a desktop", () => {
  expect(gridLayout(375, 812)).toMatchObject({ cols: 2, rows: 5 });
  expect(gridLayout(768, 1024)).toMatchObject({ cols: 4, rows: 6 });
  const d = gridLayout(1261, 764);
  expect(d.cols).toBe(5);
  expect(d.cell).toBeCloseTo(252.2, 1);
  expect(d.rows).toBe(4);
});

test("even columns are the white labelled cells, odd columns are grey", () => {
  expect([0, 1, 2, 3, 4].map(isLabelled)).toEqual([true, false, true, false, true]);
});

test("labels run through the list, one per white cell, starting with Research", () => {
  expect(labelAt(0, 0, 5)).toBe("Research");
  expect(labelAt(2, 0, 5)).toBe("User analysis");
  expect(labelAt(4, 0, 5)).toBe("Personas");
  expect(labelAt(0, 1, 5)).toBe("Research");
  expect(labelAt(2, 1, 5)).toBe("Agentic");
  expect(LABELS).toContain("Design thinking");
  expect(LABELS).toContain("Workflow mapping");
});

test("the hover is full under the pointer and fades to nothing about two cells away", () => {
  expect(influence(0, 0)).toBe(1);
  expect(influence(1, 0)).toBeLessThan(influence(0.5, 0));
  expect(influence(2.2, 0)).toBe(0);
  expect(influence(3, 3)).toBe(0);
});

test("the reveal: the card turns, grows past the screen, then the cover fades off the page", () => {
  const start = revealFrame(0);
  expect(start).toMatchObject({ flip: 0, grow: 0, cover: 1, landed: false, logo: false, done: false });
  const mid = revealFrame(0.7);
  expect(mid.flip).toBe(1);
  expect(mid.grow).toBeGreaterThan(0);
  expect(mid.cover).toBe(1);
  const late = revealFrame(1.2);
  expect(late.grow).toBe(1);
  expect(late.cover).toBeLessThan(1);
  expect(late.landed).toBe(true);
  const end = revealFrame(REVEAL_S);
  expect(end).toMatchObject({ cover: 0, logo: true, done: true });
});

test("the card is portrait, 300 px wide at most, narrower on a phone", () => {
  expect(cardSize(1261, 764)).toEqual({ cw: 300, ch: 420 });
  expect(cardSize(375, 812)).toEqual({ cw: 233, ch: 326 });
});

test("the card never outgrows a low screen", () => {
  const { ch } = cardSize(800, 338);
  expect(ch).toBeLessThan(338 * 0.75);
});
