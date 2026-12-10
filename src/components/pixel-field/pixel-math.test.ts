import { trailAlpha } from "./pixel-math";

describe("trailAlpha: newest cell brightest, fading to nothing", () => {
  test("full at birth, half way, gone at the end of its life", () => {
    expect(trailAlpha(0, 900)).toBeCloseTo(1);
    expect(trailAlpha(450, 900)).toBeGreaterThan(0);
    expect(trailAlpha(450, 900)).toBeLessThan(1);
    expect(trailAlpha(900, 900)).toBe(0);
    expect(trailAlpha(2000, 900)).toBe(0);
  });
});
