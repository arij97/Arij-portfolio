import { PINK } from "@/lib/brand";
import type { Recommendation } from "../recommendations-data";
import { CARD_H, CARD_W } from "./geometry";
import { eo } from "./math";
import { LINE_EVERY, LINES_FROM, MAX_LINES, RISE } from "./timeline";

type Ctx = CanvasRenderingContext2D;

/** Each card's face and ink, in turn: black, pink, light grey, near-black, pink, off-white (text ≥ 4.5:1 on each) */
export const TONES = [
  { bg: "#111111", fg: "#ffffff", lit: PINK },
  { bg: PINK, fg: "#000000", lit: "#000000" },
  { bg: "#ececec", fg: "#111111", lit: PINK },
  { bg: "#1f1f1f", fg: "#ffffff", lit: PINK },
  { bg: PINK, fg: "#000000", lit: "#000000" },
  { bg: "#f6f6f6", fg: "#111111", lit: PINK },
] as const;

/** The faces' type: the site's own families (loaded by next/font under these names) */
export const FONT = {
  name: '600 20px Geist, "Geist Fallback", sans-serif',
  chip: '500 12px "IBM Plex Mono", monospace',
  quote: '500 28px Geist, "Geist Fallback", sans-serif',
  meta: '500 11px "IBM Plex Mono", monospace',
};

/** "#RRGGBB" and an alpha → "rgba(r,g,b,a)" */
function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Breaks text into lines no wider than `width` at the current font */
export function wrap(c: Ctx, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * One recommendation's face, in card px (the canvas is already scaled 2.4 ×), at the card's own time tl: the name
 * and an initials chip on top; the pull quote, its lines rising in one by one as the card holds the middle (the
 * Warp Cards' rolling value); the role and relationship small at the bottom; and six small squares, this card's lit
 * (its place among the six). A 1 px inner edge keeps the card apart from the page in either theme.
 */
export function drawFace(c: Ctx, rec: Recommendation, i: number, n: number, tl: number) {
  const tone = TONES[i % TONES.length]!;
  const { fg } = tone;
  c.fillStyle = tone.bg;
  c.fillRect(0, 0, CARD_W, CARD_H);
  c.strokeStyle = rgba(fg, 0.14);
  c.lineWidth = 1;
  c.strokeRect(0.5, 0.5, CARD_W - 1, CARD_H - 1);
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.letterSpacing = "0px";

  // the name, and the initials in a square chip
  c.font = FONT.name;
  c.fillStyle = fg;
  c.fillText(rec.name, 32, 56);
  c.font = FONT.chip;
  c.letterSpacing = "1px";
  c.strokeStyle = rgba(fg, 0.35);
  c.strokeRect(CARD_W - 32 - 40 + 0.5, 30.5, 39, 35);
  c.fillStyle = rgba(fg, 0.85);
  c.textAlign = "center";
  c.fillText(rec.initials, CARD_W - 32 - 20 + 0.5, 53);
  c.textAlign = "left";
  c.letterSpacing = "0px";

  // the quote: “…” in lines that rise in one after another while the card holds
  c.font = FONT.quote;
  c.letterSpacing = "-0.6px";
  const lines = wrap(c, `“${rec.pull}”`, CARD_W - 64).slice(0, MAX_LINES);
  const lh = 34,
    y0 = 126;
  lines.forEach((line, j) => {
    const e = eo((tl - LINES_FROM - j * LINE_EVERY) / RISE);
    c.save();
    c.beginPath();
    c.rect(0, y0 + j * lh - 28, CARD_W, lh);
    c.clip();
    c.fillStyle = rgba(fg, e);
    c.fillText(line, 32, y0 + j * lh + 18 * (1 - e));
    c.restore();
  });
  c.letterSpacing = "0px";

  // the role and relationship, small, at the bottom
  c.font = FONT.meta;
  c.letterSpacing = "1px";
  c.fillStyle = rgba(fg, 0.72);
  c.fillText(rec.role.toUpperCase(), 32, CARD_H - 56);
  c.fillStyle = rgba(fg, 0.6);
  c.fillText(rec.relationship.toUpperCase(), 32, CARD_H - 36);
  c.letterSpacing = "0px";

  // six small squares, this card's lit
  for (let k = 0; k < n; k++) {
    c.fillStyle = k === i ? tone.lit : rgba(fg, 0.18);
    c.fillRect(CARD_W - 32 - (n - k) * 14 + 4, CARD_H - 47, 10, 10);
  }
}
