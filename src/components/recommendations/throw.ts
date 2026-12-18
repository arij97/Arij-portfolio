// The recommendations card game (recommendations.tsx): where each thrown card lands on the table,
// as pure maths (tested in throw.test.ts). The cards spread across the whole table in two loose rows
// of three, lined up exactly on a grid, straight. They fill the outer
// sides first; the middle column, where the deck sits, comes last (the deck has gone by then).

export type Landing = {
  /** % of the table's width / height from its centre */
  x: number;
  y: number;
  /** deg: the slight tilt it settles at */
  rotate: number;
  /** deg: the small turn it makes on the way (the sign is the direction) */
  spin: number;
};

const COLS = [-35.5, 0, 35.5];
const ROWS = [-25, 25];

/** The order the spots fill (column, row): the outer sides first, the middle (over the deck) last */
const ORDER: [number, number][] = [
  [0, 0],
  [2, 0],
  [0, 1],
  [2, 1],
  [1, 0],
  [1, 1],
];

/** Where the k-th card thrown (of n) lands: across the table, the sides first */
export function landing(k: number, n: number): Landing {
  const perRow = Math.min(COLS.length, Math.ceil(n / ROWS.length));
  const [col, row] = perRow === 3 ? ORDER[k % ORDER.length]! : [k % perRow, Math.floor(k / perRow) % ROWS.length];
  const cols = perRow === 3 ? COLS : [-20, 20, 0].slice(0, perRow);
  return {
    // exactly on the grid: rows and columns line up
    x: cols[col]!,
    y: ROWS[row]!,
    rotate: 0,
    spin: (k % 2 ? -1 : 1) * 14,
  };
}
