import {
  ENTER_DURATION,
  INTRO_DURATION,
  enterProgress,
  handoffTransform,
  introFrame,
  loaderPercent,
  logoVisible,
} from "./timeline";

test("starts dark", () =>
  expect(introFrame(0)).toEqual({ outline: 0, edges: 0, floor: 0, name: 0, hint: 0 }));

test("outline fully in at 0.6s, no edges yet", () => {
  const f = introFrame(0.6);
  expect(f.outline).toBe(1);
  expect(f.edges).toBe(0);
});

test("edges light in order", () => {
  expect(introFrame(1.3).edges).toBeCloseTo(1.5, 1);
  expect(introFrame(2.0).edges).toBe(3);
});

test("floor and name fade 2.0 to 2.6", () => {
  expect(introFrame(2.3).name).toBeCloseTo(0.5, 1);
  expect(introFrame(2.6).floor).toBe(1);
});

test("hint appears from 2.6", () => {
  expect(introFrame(2.5).hint).toBe(0);
  expect(introFrame(3.0).hint).toBeGreaterThan(0);
});

test("end state is stable", () =>
  expect(introFrame(99)).toEqual({ outline: 1, edges: 3, floor: 1, name: 1, hint: 1 }));

test("negative time clamps", () => expect(introFrame(-1)).toEqual(introFrame(0)));

test("duration", () => expect(INTRO_DURATION).toBe(2.6));

describe("loader", () => {
  test("counts 0 to 100 over the intro, in whole percents", () => {
    expect(loaderPercent(0)).toBe(0);
    expect(loaderPercent(INTRO_DURATION / 2)).toBe(50);
    expect(loaderPercent(INTRO_DURATION)).toBe(100);
    expect(loaderPercent(99)).toBe(100);
    expect(loaderPercent(-1)).toBe(0);
  });
});

describe("enter handoff (plays on its own once lit, not on scroll)", () => {
  test("is quick: under a second", () => expect(ENTER_DURATION).toBeLessThan(1));
  test("runs 0 to 1 over the enter duration, easing in and out", () => {
    expect(enterProgress(0)).toBe(0);
    expect(enterProgress(ENTER_DURATION / 2)).toBeCloseTo(0.5);
    expect(enterProgress(ENTER_DURATION)).toBe(1);
    expect(enterProgress(ENTER_DURATION * 3)).toBe(1);
    // Eased: slower than linear at the start
    expect(enterProgress(ENTER_DURATION * 0.1)).toBeLessThan(0.1);
  });

  test("at 0 the scene is untouched", () =>
    expect(handoffTransform(0, 1200, 800)).toEqual({ x: 0, y: 0, scale: 1, opacity: 1, blur: 0 }));
  test("the triangle reaches the logo spot by 85%, so the swap happens in place", () => {
    const t = handoffTransform(0.85, 1200, 800);
    expect(t.x).toBeCloseTo(32 - 600);
    expect(t.y).toBeCloseTo(32 - 400);
    expect(t.scale).toBeCloseTo(0.15);
  });
  test("then it blurs out over the last 15%, as the logo mark sharpens in", () => {
    expect(handoffTransform(0.85, 1200, 800).blur).toBe(0);
    expect(handoffTransform(0.925, 1200, 800).blur).toBeCloseTo(4);
    expect(handoffTransform(1, 1200, 800).blur).toBe(8);
  });
  test("at 1 the triangle lands on the logo spot, small and faded out", () => {
    const t = handoffTransform(1, 1200, 800);
    // the square sits at the center (50% / 50%) of the scene; logo center is 32px from the top-left
    expect(t.x).toBeCloseTo(32 - 600);
    expect(t.y).toBeCloseTo(32 - 400);
    expect(t.scale).toBeCloseTo(0.15);
    expect(t.opacity).toBe(0);
  });
  test("stays fully visible until 85% of the handoff", () => {
    expect(handoffTransform(0.85, 1200, 800).opacity).toBe(1);
    expect(handoffTransform(0.925, 1200, 800).opacity).toBeCloseTo(0.5);
  });
  test("logo shows from 90%", () => {
    expect(logoVisible(0.89)).toBe(false);
    expect(logoVisible(0.9)).toBe(true);
  });
});

describe("handoff target follows the logo", () => {
  test("lands on a given logo centre (the logo moved in from the edges)", () => {
    const t = handoffTransform(1, 1200, 800, { x: 52, y: 48 });
    expect(t.x).toBeCloseTo(52 - 600);
    expect(t.y).toBeCloseTo(48 - 400);
  });
});
