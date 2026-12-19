import { REF_PIECES, REF_TOP, THREAD_DRAW_S, THREAD_START_S, drawn, fallbackLayout, placePieces, sampleThread } from "./hero-thread-math";

test("the thread draws itself once: nothing before it starts, all of it when the time is up, eased between", () => {
  expect(drawn(0)).toBe(0);
  expect(drawn(THREAD_START_S)).toBe(0);
  expect(drawn(THREAD_START_S + THREAD_DRAW_S)).toBe(1);
  expect(drawn(100)).toBe(1);
  expect(drawn(THREAD_START_S + THREAD_DRAW_S / 2)).toBeCloseTo(0.5, 5);
  expect(drawn(THREAD_START_S + THREAD_DRAW_S * 0.25)).toBeLessThan(0.25); // slow at the start
});

test("it takes under five seconds, so nothing keeps moving (WCAG 2.2.2)", () => {
  expect(THREAD_START_S + THREAD_DRAW_S).toBeLessThan(5);
});

test("it weaves: pieces alternate between behind the headline and in front of it, and each begins where the last ended", () => {
  const layers = REF_PIECES.map((p) => p.layer);
  expect(layers[0]).toBe("back");
  for (let i = 1; i < layers.length - 1; i++) if (layers[i] === layers[i - 1]) expect(layers[i]).toBe("back"); // only the tail stays behind
  expect(new Set(layers)).toEqual(new Set(["back", "front"]));
  const ends = REF_PIECES.flatMap((p) => p.cubics);
  for (let i = 1; i < ends.length; i++) {
    expect(ends[i]![0][0]).toBeCloseTo(ends[i - 1]![3][0], 1);
    expect(ends[i]![0][1]).toBeCloseTo(ends[i - 1]![3][1], 1);
  }
});

test("it starts at the top left and ends low on the right, and it is long", () => {
  const s = sampleThread(placePieces(fallbackLayout(1440, 900)));
  expect(s.pts[0]![0]).toBeLessThan(144);
  expect(s.pts[0]![1]).toBeLessThan(144);
  expect(s.pts.at(-1)![0]).toBeGreaterThan(1440 * 0.6);
  expect(s.pts.at(-1)![1]).toBeGreaterThan(900 * 0.8);
  expect(s.total).toBeGreaterThan(2000);
  expect(s.cum[0]).toBe(0);
  for (let i = 1; i < s.cum.length; i++) expect(s.cum[i]!).toBeGreaterThanOrEqual(s.cum[i - 1]!);
  expect(s.layer).toHaveLength(s.pts.length);
});

test("it is anchored to the headline: at 1440 wide it moves with where the headline starts, and shrinks with the screen's width", () => {
  const a = sampleThread(placePieces({ w: 1440, h: 900, top: REF_TOP }));
  const b = sampleThread(placePieces({ w: 1440, h: 900, top: REF_TOP + 100 }));
  expect(b.pts[10]![1] - a.pts[10]![1]).toBeCloseTo(100, 5);
  expect(b.pts[10]![0]).toBeCloseTo(a.pts[10]![0], 5);
  const half = sampleThread(placePieces({ w: 720, h: 900, top: REF_TOP }));
  expect(half.total).toBeCloseTo(a.total / 2, 0);
});

test("it stays inside the hero on common screens", () => {
  for (const [w, h] of [[1440, 900], [1024, 768], [1920, 1080], [768, 1024]] as const) {
    for (const [x, y] of sampleThread(placePieces(fallbackLayout(w, h))).pts) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(w);
      expect(y).toBeLessThanOrEqual(h);
    }
  }
});
