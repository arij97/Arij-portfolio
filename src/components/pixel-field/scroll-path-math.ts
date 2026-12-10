// The continuous pixel path (inspired by "follow the thread"): a spine of cells down the
// left margin, with branches along the top border of each work card. Cells behind the
// reading point are in focus, cells ahead are blurred: scrolling brings the path into focus.

export type PathLayout = {
  /** Cell size, px */
  cell: number;
  /** Left edge of the spine column (inside the page margin), px */
  spineX: number;
  /** Document y where the path starts and ends, px */
  startY: number;
  endY: number;
  /** Card top borders the path branches along: document y and the card's right edge */
  stops: { y: number; right: number }[];
};

export type PathCell = { x: number; y: number; state: "focus" | "head" | "blur" };

/** How far past a branch's line the reading point must travel to bring the whole branch into focus. */
const BRANCH_REVEAL = 400;

/** All path cells for a reading point at document y `head`. */
export function pathCells(layout: PathLayout, head: number): PathCell[] {
  const { cell, spineX, startY, endY, stops } = layout;
  const cells: PathCell[] = [];
  let headCell: PathCell | null = null;

  // Spine: one cell under the next, from start to end
  for (let y = startY; y < endY; y += cell) {
    const done = y + cell <= head;
    const c: PathCell = { x: spineX, y, state: done ? "focus" : "blur" };
    if (!done && y <= head && head < endY) {
      c.state = "head";
      headCell = c;
    }
    cells.push(c);
  }

  // Branches: along each card's top border, centred on the line, linked to the spine
  for (const stop of stops) {
    if (stop.y < startY || stop.y > endY) continue;
    const y = stop.y - cell / 2;
    const xs: number[] = [];
    for (let x = spineX + cell; x < stop.right; x += cell) xs.push(x);
    const reveal = Math.max(0, Math.min(1, (head - stop.y) / BRANCH_REVEAL));
    const focusedCount = Math.round(reveal * xs.length);
    xs.forEach((x, i) => cells.push({ x, y, state: i < focusedCount ? "focus" : "blur" }));
  }

  return headCell ? cells : cells.map((c) => (c.state === "head" ? { ...c, state: "focus" } : c));
}
