import {
  ENTER_DURATION,
  INTRO_DURATION,
  enterProgress,
  heroLands,
  introFrame,
  loaderPercent,
  logoVisible,
  spreadFrame,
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

describe("enter handoff: the orb spreads open onto the page (plays on its own at 100%)", () => {
  test("smooth, not rushed: about a second", () => {
    expect(ENTER_DURATION).toBeGreaterThanOrEqual(1);
    expect(ENTER_DURATION).toBeLessThanOrEqual(1.4);
  });
  test("runs 0 to 1 over the enter duration, easing in and out", () => {
    expect(enterProgress(0)).toBe(0);
    expect(enterProgress(ENTER_DURATION / 2)).toBeCloseTo(0.5);
    expect(enterProgress(ENTER_DURATION)).toBe(1);
    expect(enterProgress(ENTER_DURATION * 3)).toBe(1);
    expect(enterProgress(ENTER_DURATION * 0.1)).toBeLessThan(0.1);
  });

  test("at 0 the scene is untouched: no hole, no swell, no blur", () => {
    expect(spreadFrame(0, 1200, 800)).toEqual({ scale: 1, blur: 0, hole: 0, soft: 0, opacity: 1, copy: 1 });
  });
  test("the orb swells and softens as it spreads", () => {
    const mid = spreadFrame(0.5, 1200, 800);
    expect(mid.scale).toBeGreaterThan(1);
    expect(mid.blur).toBeGreaterThan(0);
    expect(spreadFrame(1, 1200, 800).scale).toBeGreaterThan(mid.scale);
  });
  test("a soft round window opens from the orb's centre and grows past the corners", () => {
    const steps = [0.1, 0.3, 0.5, 0.7, 0.9].map((h) => spreadFrame(h, 1200, 800));
    for (let i = 1; i < steps.length; i++) expect(steps[i]!.hole).toBeGreaterThan(steps[i - 1]!.hole);
    // At 1, hole (in the scaled layer) covers the screen's half-diagonal, soft edge included
    const end = spreadFrame(1, 1200, 800);
    expect(end.hole * end.scale).toBeGreaterThanOrEqual(Math.hypot(600, 400));
  });
  test("starts slowly from the orb, then opens up", () => {
    expect(spreadFrame(0.25, 1200, 800).hole).toBeLessThan(spreadFrame(1, 1200, 800).hole * 0.2);
  });
  test("the loader and Skip clear out in the first half; the layer is gone at the end", () => {
    expect(spreadFrame(0.5, 1200, 800).copy).toBe(0);
    expect(spreadFrame(1, 1200, 800).opacity).toBe(0);
  });
  test("the hero's red shadows settle in while the window opens; the logo shows near the end", () => {
    expect(heroLands(0.3)).toBe(false);
    expect(heroLands(0.35)).toBe(true);
    expect(logoVisible(0.84)).toBe(false);
    expect(logoVisible(0.85)).toBe(true);
  });
});
