import { ease } from "./math";

/** How many cards ride the track: one per recommendation */
export const COUNT = 6;
/** s: how long each card holds in the middle (long enough to read its quote) */
export const HOLD = 3.2;
/** s: how long the track takes to move one card on */
export const MOVE = 0.9;
/** s: one card's turn, hold + move */
export const PERIOD = HOLD + MOVE;
/** s: the loop */
export const LOOP = COUNT * PERIOD;

/** s into a card's own time: its quote's first line rises in, then one line every LINE_EVERY */
export const LINES_FROM = 0.2;
export const LINE_EVERY = 0.16;
/** s: how long one line takes to rise in */
export const RISE = 0.4;
/** The most lines a quote shows */
export const MAX_LINES = 9;
/** A card's own time is held between these (s), its first line starting and its last one settled: outside them
    its face stands still, so the engine doesn't draw it again */
export const TIME_FROM = LINES_FROM;
export const TIME_TO = LINES_FROM + (MAX_LINES - 1) * LINE_EVERY + RISE;

/** The track's position at t (any value: it wraps): k while card k holds, then eased on to k + 1 */
export function offset(t: number) {
  t = ((t % LOOP) + LOOP) % LOOP;
  const k = Math.floor(t / PERIOD),
    f = t - k * PERIOD;
  return k + (f < HOLD ? 0 : ease((f - HOLD) / MOVE));
}

/** Card i's place at track position o: 0 in the middle, ±1 the neighbours */
export function slot(i: number, o: number) {
  let p = (((i - o) % COUNT) + COUNT) % COUNT;
  if (p >= COUNT / 2) p -= COUNT;
  return p;
}

/** Card i's own time at t: 0 as it arrives in the middle, wrapped into −LOOP/2 … LOOP/2 */
export function cardTime(t: number, i: number) {
  let tl = (((t - i * PERIOD) % LOOP) + LOOP) % LOOP;
  if (tl > LOOP / 2) tl -= LOOP;
  return tl;
}

/** The card in the middle at t (the one holding, or the one arriving) */
export const middleCard = (t: number) => Math.round(offset(t)) % COUNT;

/** The moment card k has settled in the middle with its whole quote shown */
export const settledAt = (k: number) => k * PERIOD + 2.0;
