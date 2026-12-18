import { BUFFER, CARD_H, CARD_RADIUS, CARD_W, STAGE } from "./geometry";
import type { View } from "./view";

/** Without WebGL 2: the same track drawn flat with the 2D canvas (no bend, no smear). Null without a 2D canvas. */
export function createFlat(canvas: HTMLCanvasElement, faces: HTMLCanvasElement[]): View | null {
  const c = canvas.getContext("2d");
  if (!c) return null;
  const k = BUFFER / STAGE; // buffer px per stage px
  return {
    begin() {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      return true;
    },
    upload() {},
    card(i, x, s) {
      const w = CARD_W * s * k,
        h = CARD_H * s * k,
        left = (STAGE / 2 + x) * k - w / 2,
        top = (STAGE / 2) * k - h / 2;
      c.save();
      c.beginPath();
      c.roundRect(left, top, w, h, CARD_RADIUS * s * k);
      c.clip();
      c.drawImage(faces[i]!, left, top, w, h);
      c.restore();
    },
    dispose() {},
  };
}
