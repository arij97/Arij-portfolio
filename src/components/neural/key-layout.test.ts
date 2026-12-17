import { BODY_W, KEYS, PINK_ROW, U, rowUnits } from "./key-layout";

test("every row spans the same 14.5 keys, so the board is a clean rectangle", () => {
  for (const u of rowUnits()) expect(u).toBeCloseTo(14.5);
  expect(BODY_W).toBeCloseTo(14.5 * U + 1.2);
});

test("a full Mac layout: letters, numbers, modifiers, arrows", () => {
  const ids = KEYS.map((k) => k.id);
  for (const id of ["esc", "Q", "A", "Z", "space", "command", "left", "up", "down", "right"]) expect(ids).toContain(id);
  expect(KEYS.length).toBe(80);
});

test("the pink row sits right of the space bar: Blur, Focus, Design, Code", () => {
  const space = KEYS.findIndex((k) => k.id === "space");
  const row = KEYS.slice(space + 1, space + 5);
  expect(row.map((k) => k.legend.small)).toEqual([...PINK_ROW]);
  for (const k of row) expect(k.legend.pink).toBe(true);
  expect(KEYS.filter((k) => k.legend.pink)).toHaveLength(4);
});

test("no two caps overlap", () => {
  for (let i = 0; i < KEYS.length; i++)
    for (let j = i + 1; j < KEYS.length; j++) {
      const a = KEYS[i]!;
      const b = KEYS[j]!;
      const overlap = Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1e-6 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 1e-6;
      expect(overlap, `${a.id} / ${b.id}`).toBe(false);
    }
});
