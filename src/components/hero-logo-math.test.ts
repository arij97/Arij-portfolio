import { LOGO_ASPECT, floatPose, lean, logoHeight } from "./hero-logo-math";

test("the logo is big: most of the hero's height on a desktop, and it never runs off the sides on a phone", () => {
  expect(logoHeight(3.6 * 1.78, 3.6)).toBeCloseTo(3.6 * 2 * 0.6, 5);
  const phoneHalfW = 3.6 * 0.46;
  const h = logoHeight(phoneHalfW, 3.6);
  expect(h).toBeLessThan(3.6 * 2 * 0.6);
  expect(h * LOGO_ASPECT).toBeLessThanOrEqual(phoneHalfW * 2);
});

test("the logo's shape is the real one: 5132 wide by 6031 tall", () => {
  expect(LOGO_ASPECT).toBeCloseTo(5132 / 6031, 6);
});

test("the pointer leans it toward itself: 0 in the middle, ±1 at the edges, 0 when it's away", () => {
  expect(lean(500, 1000)).toBe(0);
  expect(lean(1000, 1000)).toBe(1);
  expect(lean(0, 1000)).toBe(-1);
  expect(lean(1500, 1000)).toBe(1);
  expect(lean(null, 1000)).toBe(0);
});

test("it floats and breathes: always moving a little, never far, never turned away from you", () => {
  for (let t = 0; t < 60; t += 0.7) {
    const p = floatPose(t);
    expect(Math.abs(p.bob)).toBeLessThanOrEqual(0.3);
    expect(Math.abs(p.drift)).toBeLessThanOrEqual(0.25);
    expect(Math.abs(p.sway)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(p.puff - 1)).toBeLessThanOrEqual(0.025);
  }
  expect(floatPose(0)).not.toEqual(floatPose(3));
});
