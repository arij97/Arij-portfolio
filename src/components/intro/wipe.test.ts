import {
  CENTER,
  ENTER_DURATION,
  INTRO_DURATION,
  brushWidth,
  fitComp,
  formatPercent,
  lineBlur,
  loaderPercent,
  outroFrame,
  wipeShown,
} from "./wipe";

test("the wipe waits a beat, then runs to the end of the intro and never goes back", () => {
  expect(wipeShown(0)).toBe(0);
  expect(wipeShown(0.5)).toBe(0);
  expect(wipeShown(INTRO_DURATION)).toBe(1);
  let last = 0;
  for (let t = 0; t <= INTRO_DURATION + 0.5; t += 0.05) {
    expect(wipeShown(t)).toBeGreaterThanOrEqual(last);
    last = wipeShown(t);
  }
});

test("the counter follows the wipe, always two digits", () => {
  expect(loaderPercent(0)).toBe(0);
  expect(loaderPercent(INTRO_DURATION)).toBe(100);
  expect(formatPercent(0)).toBe("00%");
  expect(formatPercent(4)).toBe("04%");
  expect(formatPercent(100)).toBe("100%");
});

test("the trail starts thin and widens over the first fifth", () => {
  expect(brushWidth(0)).toBeCloseTo(105);
  expect(brushWidth(0.2)).toBe(300);
  expect(brushWidth(1)).toBe(300);
});

test("the comp covers the screen, centred", () => {
  expect(fitComp(1920, 1080)).toEqual({ s: 1, ox: 0, oy: 0 });
  const phone = fitComp(375, 812);
  expect(1080 * phone.s).toBeCloseTo(812);
  expect(phone.ox).toBeLessThan(0);
  // The spiral's centre stays near the middle of the screen
  expect(phone.ox + CENTER.x * phone.s).toBeCloseTo(375 / 2, -1);
});

test("handoff: square, then copy, go; the patch grows to cover the screen; nothing stays", () => {
  const start = outroFrame(0);
  expect(start).toEqual({ square: 1, copy: 1, expand: 1, mist: 1 });
  expect(outroFrame(0.3 * ENTER_DURATION).square).toBe(0);
  expect(outroFrame(0.45 * ENTER_DURATION).copy).toBeCloseTo(0);
  const end = outroFrame(ENTER_DURATION);
  expect(end.expand).toBe(7);
  expect(end.mist).toBe(0);
});

test("the line starts blurry and is sharp before the wipe ends", () => {
  expect(lineBlur(0)).toBe(8);
  expect(lineBlur(0.4)).toBeGreaterThan(0);
  expect(lineBlur(0.75)).toBe(0);
  expect(lineBlur(1)).toBe(0);
});
