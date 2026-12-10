import {
  ENTER_DURATION,
  INTRO_DURATION,
  enterProgress,
  doorSize,
  flyFrame,
  heroLands,
  introFrame,
  loaderPercent,
  logoVisible,
  walkFrame,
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

describe("the walk: a small figure walks down the corridor toward the light as the loader fills", () => {
  test("starts near you, low and bigger; ends at the doorway, small", () => {
    const start = walkFrame(0);
    const end = walkFrame(1);
    expect(start.scale).toBeGreaterThan(end.scale);
    expect(start.depth).toBe(0);
    expect(end.depth).toBe(1);
  });
  test("keeps moving the whole time, easing out as it reaches the door", () => {
    const d = [0.2, 0.4, 0.6, 0.8, 1].map((t) => walkFrame(t).depth);
    for (let i = 1; i < d.length; i++) expect(d[i]!).toBeGreaterThan(d[i - 1]!);
    expect(d[4]! - d[3]!).toBeLessThan(d[1]! - d[0]!);
  });
  test("blur to focus: the scene sharpens from a soft blur to crisp edges by the end", () => {
    expect(walkFrame(0).focus).toBe(0);
    expect(walkFrame(0.5).focus).toBeGreaterThan(0.3);
    expect(walkFrame(1).focus).toBe(1);
  });
  test("clamps outside 0..1", () => {
    expect(walkFrame(-1)).toEqual(walkFrame(0));
    expect(walkFrame(2)).toEqual(walkFrame(1));
  });
});

describe("the doorway's shape", () => {
  test("wide and low on wide screens", () => {
    const d = doorSize(1600, 900);
    expect(d.x).toBeGreaterThan(d.y * 2);
  });
  test("taller and narrower on phones, so it still reads as a door", () => {
    const d = doorSize(375, 812);
    expect(d.y).toBeGreaterThan(d.x * 0.8);
    // never wider than the screen
    expect(d.x * 2).toBeLessThan(375 / 812);
  });
});

describe("enter handoff: the view flies through the light into the page (plays on its own at 100%)", () => {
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
  test("at 0 the scene is untouched", () => {
    expect(flyFrame(0)).toEqual({ scale: 1, blur: 0, opacity: 1, copy: 1 });
  });
  test("pushes forward through the doorway, faster and faster, until its light fills the screen", () => {
    const s = [0.25, 0.5, 0.75, 1].map((h) => flyFrame(h).scale);
    for (let i = 1; i < s.length; i++) expect(s[i]!).toBeGreaterThan(s[i - 1]!);
    expect(s[1]! - 1).toBeLessThan(s[3]! - s[2]!);
    expect(flyFrame(1).scale).toBeGreaterThanOrEqual(8);
  });
  test("the red light then fades into the black hero; loader and Skip clear first", () => {
    expect(flyFrame(0.5).copy).toBe(0);
    expect(flyFrame(0.6).opacity).toBe(1);
    expect(flyFrame(1).opacity).toBe(0);
  });
  test("the hero's red shadows settle in as you pass through; the logo shows near the end", () => {
    expect(heroLands(0.3)).toBe(false);
    expect(heroLands(0.6)).toBe(true);
    expect(logoVisible(0.84)).toBe(false);
    expect(logoVisible(0.85)).toBe(true);
  });
});
