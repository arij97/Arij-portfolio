// The track's sizes (from the Warp Cards build prompt): a 1080 × 1080 stage, 400 × 520 cards drawn at 2.4 ×.

/** px: the stage is one square, scaled as a whole to the space it has */
export const STAGE = 1080;
/** px: the WebGL canvas's drawing buffer, 2 × the stage */
export const BUFFER = 2160;
/** Stage px of the square actually shown: the middle band, cut top and bottom (the bent cards run off it) */
export const SHOWN_H = 720;

/** Stage px: one card */
export const CARD_W = 400;
export const CARD_H = 520;
export const CARD_RADIUS = 32;
/** Each card's face is drawn at 2.4 × into its own 960 × 1248 canvas, the texture the track bends */
export const TEXTURE_SCALE = 2.4;

/** The bendable mesh under each card: 96 × 28 quads over the card plus 90 px all round for its soft edge */
export const MESH_COLS = 96;
export const MESH_ROWS = 28;
export const MESH_MARGIN = 90;

/** Stage px from the middle to a neighbour's centre, before the bend */
export const SPACING = 474;
/** Cards further than this from the middle (in places) aren't drawn */
export const VISIBLE = 2.2;

/** Where a card in place p sits, before the bend: x (stage px from the middle) and scale */
export function place(p: number) {
  const ap = Math.abs(p),
    s = 1 - 0.16 * Math.min(ap, 1) - 0.06 * Math.max(ap - 1, 0);
  const x = Math.sign(p) * (SPACING * Math.min(ap, 1) + (ap > 1 ? (ap - 1) * SPACING * 1.05 : 0));
  return { x, s };
}
