import type { Recommendation } from "../recommendations-data";
import { drawFace } from "./faces";
import { createFlat } from "./flat";
import { CARD_H, CARD_W, TEXTURE_SCALE, VISIBLE, place } from "./geometry";
import { clamp } from "./math";
import { COUNT, TIME_FROM, TIME_TO, cardTime, offset, slot } from "./timeline";
import type { View } from "./view";
import { createWarp } from "./warp";

export interface Engine {
  /** Draws moment t (s, any value: it wraps into the loop) */
  draw: (t: number) => void;
  /** true: the bend (WebGL 2); false: flat cards */
  bent: boolean;
  dispose: () => void;
}

/**
 * The track on its canvas (after the Warp Cards build prompt). Each frame: where the track is, the face of every
 * card near the middle drawn at its own time into its 2D canvas and handed to the view (only while its quote is
 * moving: a still face is kept), then the cards drawn from the outside in. Null if the canvas can't be drawn on at all.
 */
export function createEngine(canvas: HTMLCanvasElement, recs: readonly Recommendation[]): Engine | null {
  const n = Math.min(recs.length, COUNT);
  const faces = Array.from({ length: n }, () => {
    const cv = document.createElement("canvas");
    cv.width = CARD_W * TEXTURE_SCALE;
    cv.height = CARD_H * TEXTURE_SCALE;
    return cv;
  });
  const ctx = faces.map((cv) => cv.getContext("2d"));
  if (ctx.some((c) => !c)) return null;
  let last = 0;
  const drawn: (number | undefined)[] = []; // the card time each face was last drawn at
  const warp = createWarp(canvas, faces, () => {
    drawn.length = 0; // a new context has no faces yet
    draw(last);
  });
  const view: View | null = warp ?? createFlat(canvas, faces);
  if (!view) return null;

  function draw(t: number) {
    last = t;
    if (!view!.begin()) return;
    const o = offset(t);
    const list = recs
      .slice(0, n)
      .map((rec, i) => ({ rec, i, p: slot(i, o) }))
      .filter((e) => Math.abs(e.p) < VISIBLE);
    for (const e of list) {
      const tl = clamp(cardTime(t, e.i), TIME_FROM, TIME_TO);
      if (drawn[e.i] === tl) continue;
      drawn[e.i] = tl;
      const c = ctx[e.i]!;
      c.setTransform(TEXTURE_SCALE, 0, 0, TEXTURE_SCALE, 0, 0);
      drawFace(c, e.rec, e.i, n, tl);
      view!.upload(e.i);
    }
    // the far cards first, the middle one last
    list.sort((a, b) => Math.abs(b.p) - Math.abs(a.p));
    for (const e of list) {
      const g = place(e.p);
      view!.card(e.i, g.x, g.s);
    }
  }

  return { draw, bent: !!warp, dispose: () => view.dispose() };
}
