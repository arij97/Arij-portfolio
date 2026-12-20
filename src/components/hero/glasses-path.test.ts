import {
  clamp,
  damp,
  endCamera,
  FOV,
  frameAt,
  isWide,
  LENS,
  lensEdge,
  lensOutline,
  SITTER,
  smooth,
  type View,
} from "./glasses-path";

const desktop: View = { w: 1440, h: 900, top: 76, words: 520 };
const phone: View = { w: 375, h: 667, top: 76, words: 380 };
const screens: [string, View][] = [
  ["desktop", desktop],
  ["phone", phone],
];
const still = { x: 0, y: 0, on: 0 };

test("smooth and clamp hold at their edges", () => {
  expect(smooth(0.2, 0.4, 0.2)).toBe(0);
  expect(smooth(0.2, 0.4, 0.4)).toBe(1);
  expect(smooth(0.2, 0.4, 0.3)).toBeCloseTo(0.5);
  expect(clamp(-0.01)).toBe(0);
  expect(clamp(1.01)).toBe(1);
});

test("the lens has a flat top, its widest point near the middle and a round bottom, the same left and right", () => {
  const edge = lensOutline(96);
  for (const p of edge) {
    expect(lensEdge(p.x, p.y)).toBeCloseTo(0);
    expect(lensEdge(-p.x, p.y)).toBeCloseTo(0);
  }
  const widest = edge.reduce((a, b) => (b.x > a.x ? b : a));
  expect(Math.abs(widest.y)).toBeLessThan(0.06);
  expect(lensEdge(LENS.flat * 0.6, LENS.top)).toBeCloseTo(0); // still flat away from the middle
  expect(lensEdge(0, LENS.low - LENS.r)).toBeCloseTo(0);
});

test("damp gives the same result in one long frame or two short ones", () => {
  expect(damp(damp(0, 1, 7, 0.01), 1, 7, 0.01)).toBeCloseTo(
    damp(0, 1, 7, 0.02),
  );
});

test.each(screens)(
  "%s: it starts blurred with the right lens on Arij's face, and ends sharp with the words",
  (_, v) => {
    const a = frameAt(0, v, still);
    expect(a.blur).toBeGreaterThan(0.3);
    expect([a.words, a.start, a.glasses.opacity]).toEqual([0, 1, 1]);
    // the sight line to her face goes through the middle of the right lens
    const t = (a.cam.z - a.glasses.z) / a.cam.z;
    expect(a.cam.x * (1 - t)).toBeCloseTo(
      a.glasses.x + LENS.cx * a.glasses.scale,
    );
    expect(a.cam.y + (SITTER.face - a.cam.y) * t).toBeCloseTo(a.glasses.y);

    const b = frameAt(1, v, still);
    expect([b.blur, b.words, b.start, b.glasses.opacity]).toEqual([0, 1, 0, 0]);
  },
);

test.each(screens)(
  "%s: it only ever gets sharper, and the room is sharp before the frame starts to go",
  (_, v) => {
    let last = Infinity;
    for (let p = 0; p <= 1; p += 0.005) {
      const f = frameAt(p, v, still);
      expect(f.blur).toBeLessThanOrEqual(last);
      last = f.blur;
      if (f.glasses.opacity < 1) expect(f.blur).toBe(0);
    }
  },
);

test("the mouse moves the glasses at the start, and no longer once they are on", () => {
  const right = { x: 1, y: 0, on: 1 };
  expect(frameAt(0, desktop, right).glasses.x).toBeGreaterThan(
    frameAt(0, desktop, still).glasses.x,
  );
  const f = frameAt(0.6, desktop, right);
  expect(f.glasses.x).toBeCloseTo(f.cam.x);
});

test("on a tall screen Arij ends up between the header and the words", () => {
  expect(isWide(phone)).toBe(false);
  const c = endCamera(phone);
  const half = Math.tan((FOV / 2) * (Math.PI / 180)) * c.z;
  const px = (y: number) => ((1 - (y - c.y) / half) / 2) * phone.h;
  expect(px(SITTER.y + SITTER.h / 2)).toBeGreaterThanOrEqual(phone.top);
  expect(px(SITTER.y - SITTER.h / 2)).toBeLessThanOrEqual(phone.words);
});
