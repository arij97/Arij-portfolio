import { BEAT_S, BEATS, BPM, CAMERA, INTRO_S, LAND_S, PIXEL, expIn, expOut, poseAt, settle, type Home } from "./intro-timeline";

// the four shapes of the mark, in units of its height from its middle: three black ones in the corners and the circle top right
const homes: Home[] = [
  { x: -0.3, y: 0.28 },
  { x: -0.3, y: -0.3 },
  { x: 0.3, y: -0.3 },
  { x: 0.32, y: 0.3 },
];

test("it keeps the showreel's tempo: 120 BPM, nine beats, under five seconds", () => {
  expect(BPM).toBe(120);
  expect(BEAT_S).toBe(0.5);
  expect(BEATS).toBe(9);
  expect(INTRO_S).toBe(4.5);
  expect(INTRO_S).toBeLessThan(5); // so nothing keeps moving (WCAG 2.2.2)
  expect(LAND_S).toBeLessThan(INTRO_S);
  expect(LAND_S).toBeGreaterThan(8 * BEAT_S - 0.2);
});

test("springs and exponential easing, never a bounce: nothing overshoots 1 or goes below 0", () => {
  for (let i = 0; i <= 100; i++) {
    const x = i / 100;
    for (const f of [expOut, expIn, settle]) {
      expect(f(x)).toBeGreaterThanOrEqual(0);
      expect(f(x)).toBeLessThanOrEqual(1);
    }
  }
  expect([expOut(0), expOut(1), expIn(0), expIn(1), settle(0), settle(1)]).toEqual([0, 1, 0, 1, 0, 1]);
  // each only ever rises
  for (const f of [expOut, expIn, settle]) for (let i = 1; i <= 100; i++) expect(f(i / 100)).toBeGreaterThanOrEqual(f((i - 1) / 100));
});

test("beat 1: only a pink pixel, at the centre, snapping in", () => {
  const p = poseAt(0.25, homes);
  expect(p.pixel.visible).toBe(true);
  expect(p.pixel.size).toBeGreaterThan(0);
  expect(p.pixel.size).toBeLessThanOrEqual(PIXEL);
  expect(p.pixel).toMatchObject({ x: 0, y: 0, morph: 0 });
  expect(p.shapes.every((s) => !s.visible)).toBe(true);
});

test("beat 2: the pixel turns from a square into a circle and heads for its place", () => {
  const a = poseAt(0.6, homes).pixel;
  const b = poseAt(0.95, homes).pixel;
  expect(b.morph).toBeGreaterThan(a.morph);
  expect(b.morph).toBeGreaterThan(0.95);
  expect(b.x).toBeGreaterThan(a.x);
  expect(b.size).toBeGreaterThan(PIXEL);
});

test("beat 3: the other three slide in from outside and the mark is whole and flat", () => {
  const mid = poseAt(1.2, homes);
  expect(mid.shapes[0]!.visible).toBe(true);
  expect(Math.hypot(mid.shapes[0]!.x, mid.shapes[0]!.y)).toBeGreaterThan(Math.hypot(homes[0]!.x, homes[0]!.y)); // still on its way in
  const whole = poseAt(1.5, homes);
  expect(whole.shapes.every((s) => s.visible)).toBe(true);
  expect(whole.shapes[3]!.visible).toBe(true); // the real circle has taken over from the pixel
  expect(whole.pixel.visible).toBe(false);
  homes.forEach((h, i) => {
    expect(whole.shapes[i]!.x).toBeCloseTo(h.x, 2);
    expect(whole.shapes[i]!.y).toBeCloseTo(h.y, 2);
  });
  expect(whole.shapes.every((s) => s.depth === 0)).toBe(true); // flat
});

test("beat 4: it turns three-dimensional: the shapes grow their depth", () => {
  expect(poseAt(1.75, homes).shapes[0]!.depth).toBeGreaterThan(0.5);
  expect(poseAt(2.0, homes).shapes[0]!.depth).toBeCloseTo(1, 1);
});

test("beats 4–6: it turns once all the way round, ending facing you", () => {
  expect(poseAt(1.5, homes).turn).toBe(0);
  const half = poseAt(2.25, homes).turn;
  expect(half).toBeGreaterThan(0);
  expect(half).toBeLessThan(Math.PI * 2);
  expect(poseAt(3.0, homes).turn).toBeCloseTo(2 * Math.PI, 5);
});

test("beat 7: the shapes split apart, each turning a quarter; beat 8: they leave the frame while the camera pushes in", () => {
  const whole = poseAt(3.0, homes).shapes[0]!;
  const split = poseAt(3.5, homes).shapes[0]!;
  expect(Math.hypot(split.x, split.y)).toBeGreaterThan(Math.hypot(whole.x, whole.y));
  expect(Math.abs(split.rz)).toBeCloseTo(Math.PI / 2, 1);
  expect(poseAt(3.0, homes).camera).toBe(CAMERA.start);
  const gone = poseAt(4.0, homes);
  expect(gone.camera).toBeLessThan(CAMERA.start / 2);
  for (const s of gone.shapes) expect(Math.hypot(s.x, s.y)).toBeGreaterThan(4); // far out of the frame
});

test("beat 9: the page is handed over just before the end, and the intro is done at 4.5 s", () => {
  expect(poseAt(LAND_S - 0.01, homes).landed).toBe(false);
  expect(poseAt(LAND_S, homes).landed).toBe(true);
  expect(poseAt(INTRO_S - 0.01, homes).done).toBe(false);
  expect(poseAt(INTRO_S, homes).done).toBe(true);
});

test("something happens on every beat: the pose changes across each half second", () => {
  for (let b = 0; b < 8; b++) {
    const a = JSON.stringify(poseAt(b * BEAT_S + 0.01, homes));
    const z = JSON.stringify(poseAt((b + 1) * BEAT_S - 0.01, homes));
    expect(a).not.toBe(z);
  }
});
