// The intro's grid and its reveal, as pure maths (intro.tsx, intro-scene.tsx): tested in intro-grid.test.ts.

/** What the labelled cells say: the work, the methods and the places. [DRAFT COPY] for the extra ones. */
export const LABELS = [
  "Research",
  "User analysis",
  "Personas",
  "Research",
  "Agentic",
  "Design thinking",
  "Workflow mapping",
  "Prototyping",
  "Accessibility",
  "Design systems",
  "Wireframes",
  "User flows",
  "KORA Cortex",
  "AI-RE",
  "Avidia",
  "Winderon",
];

/** Square cells filling the screen: 2 columns on a phone, 4 on a tablet, 5 on a desktop. */
export function gridLayout(w: number, h: number) {
  const cols = w < 640 ? 2 : w < 1024 ? 4 : 5;
  const cell = w / cols;
  return { cols, rows: Math.ceil(h / cell), cell };
}

/** Even columns are the white, labelled ones; odd columns are the pale grey ones in between. */
export const isLabelled = (col: number) => col % 2 === 0;

/** The label of the white cell at (col, row), cycling through LABELS. */
export function labelAt(col: number, row: number, cols: number): string {
  const perRow = Math.ceil(cols / 2);
  return LABELS[(row * perRow + Math.floor(col / 2)) % LABELS.length]!;
}

/**
 * How much a cell reacts to the pointer, 0..1: full under it, fading out over about two cells
 * (dx, dy are in cells), so a hover ripples outwards.
 */
export function influence(dx: number, dy: number): number {
  const d = Math.hypot(dx, dy);
  return Math.max(0, 1 - d / 2.2) ** 2;
}

/** s the card sits there, the grid reacting to the pointer, before it turns itself over (a click or tap turns it sooner) */
export const AUTO_FLIP_S = 3;
/** s the reveal takes */
export const REVEAL_S = 1.6;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

export type RevealFrame = {
  /** 0..1 how far the card has turned over (0 face up, 1 face down) */
  flip: number;
  /** 0..1 how far the card has grown to fill the screen */
  grow: number;
  /** 0..1 the cover's opacity: it stays until the card fills the screen, then fades off the hero */
  cover: number;
  /** the hero "lands" (its agents start building) */
  landed: boolean;
  /** the logo and nav show */
  logo: boolean;
  /** the intro is over */
  done: boolean;
};

/**
 * 0.0–0.7 the card turns over · 0.6–1.2 it grows past the edges of the screen ·
 * 1.1–1.6 the cover fades away and the page is there.
 */
export function revealFrame(t: number): RevealFrame {
  return {
    flip: smooth(t / 0.7),
    grow: smooth((t - 0.6) / 0.6),
    cover: 1 - smooth((t - 1.1) / 0.5),
    landed: t >= 1.1,
    logo: t >= 1.4,
    done: t >= REVEAL_S,
  };
}

/** px: the card in the middle, portrait (narrower than the screen on a phone, shorter on a low screen) */
export function cardSize(w: number, h: number) {
  const cw = Math.round(Math.min(300, w * 0.62, (h * 0.72) / 1.4));
  return { cw, ch: Math.round(cw * 1.4) };
}
