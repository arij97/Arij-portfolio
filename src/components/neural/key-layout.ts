// The hero keyboard's keys (keyboard-model.ts), after Uberdesigner's Vibetyper brief, in Arij's
// design: a low-profile Mac layout whose four keys right of the space bar are a pink row of her
// own, Blur, Focus, Design and Code. Units are centimetres: one key unit (u) is a 19 mm pitch.
// Rows run back (the half-height function row) to front.

export const U = 1.9;
/** pitch minus cap size: the gap between caps */
export const GAP = 0.36;
export const MARGIN = 0.6;

/** [DRAFT COPY] The pink row, left to right */
export const PINK_ROW = ["Blur", "Focus", "Design", "Code"] as const;

export type Legend = {
  /** one centred glyph (letters) */
  main?: string;
  /** shifted symbol above the main one (number row) */
  top?: string;
  /** a small label (modifiers, function keys, the pink row) */
  small?: string;
  pink?: boolean;
  /** half height, at the top or bottom of its row; `stack` shares the previous key's column */
  half?: "top" | "bottom";
  stack?: boolean;
};

export type Key = { id: string; row: number; x: number; z: number; w: number; d: number; legend: Legend };

type Def = [id: string, units: number, legend: Legend];
const L = (c: string): Def => [c, 1, { main: c }];
const N = (top: string, main: string): Def => [main, 1, { top, main }];
const S = (id: string, u: number, small: string): Def => [id, u, { small }];

const ROWS: { h: number; keys: Def[] }[] = [
  { h: 0.55, keys: [S("esc", 1.5, "esc"), ...Array.from({ length: 12 }, (_, i) => S(`F${i + 1}`, 1, `F${i + 1}`)), S("power", 1, "◉")] },
  {
    h: 1,
    keys: [N("~", "`"), N("!", "1"), N("@", "2"), N("#", "3"), N("$", "4"), N("%", "5"), N("^", "6"), N("&", "7"), N("*", "8"), N("(", "9"), N(")", "0"), N("_", "–"), N("+", "="), S("delete", 1.5, "delete")],
  },
  { h: 1, keys: [S("tab", 1.5, "tab"), ..."QWERTYUIOP".split("").map(L), N("{", "["), N("}", "]"), N("|", "\\")] },
  { h: 1, keys: [S("caps", 1.75, "caps lock"), ..."ASDFGHJKL".split("").map(L), N(":", ";"), N('"', "'"), S("return", 1.75, "return")] },
  { h: 1, keys: [S("shift", 2.25, "shift"), ..."ZXCVBNM".split("").map(L), N("<", ","), N(">", "."), N("?", "/"), S("rshift", 2.25, "shift")] },
  {
    h: 1,
    keys: [
      S("fn", 1, "fn"),
      S("control", 1, "control"),
      S("option", 1, "option"),
      S("command", 1.25, "command"),
      ["space", 3.25, {}],
      ...PINK_ROW.map((p): Def => [p.toLowerCase(), 1, { small: p, pink: true }]),
      ["left", 1, { small: "←", half: "bottom" }],
      ["up", 1, { small: "↑", half: "top" }],
      ["down", 1, { small: "↓", half: "bottom", stack: true }],
      ["right", 1, { small: "→", half: "bottom" }],
    ],
  },
];

const ROWS_W = 14.5 * U;
const ROWS_D = ROWS.reduce((s, r) => s + r.h, 0) * U;
export const BODY_W = ROWS_W + MARGIN * 2;
export const BODY_D = ROWS_D + MARGIN * 2;

/** Every key, flattened: its cap's centre (x, z) and size (w, d), centred on the board */
export const KEYS: Key[] = (() => {
  const out: Key[] = [];
  let z = -ROWS_D / 2;
  ROWS.forEach((row, r) => {
    let x = -ROWS_W / 2;
    const rowD = row.h * U;
    for (const [id, u, legend] of row.keys) {
      const kw = u * U;
      const kh = legend.half ? rowD / 2 : rowD;
      if (legend.stack) x -= kw;
      const cz = legend.half === "top" ? z + kh / 2 : legend.half === "bottom" ? z + rowD - kh / 2 : z + rowD / 2;
      out.push({ id, row: r, x: x + kw / 2, z: cz, w: kw - GAP, d: kh - GAP, legend });
      x += kw;
    }
    z += rowD;
  });
  return out;
})();

/** Each row's width in key units (every row spans the same 14.5u) */
export const rowUnits = () => ROWS.map((r) => r.keys.reduce((s, [, u, l]) => s + (l.stack ? 0 : u), 0));
