import { existsSync } from "node:fs";
import { join } from "node:path";
import { SLIDES, nextSlide } from "./screen-slides";

test("every picture has a caption for screen readers; every screenshot file exists", () => {
  for (const s of SLIDES) {
    expect(s.caption.length).toBeGreaterThan(20);
    if (s.kind === "image") expect(existsSync(join(process.cwd(), "public", s.src))).toBe(true);
  }
});

test("only Cortex's own example screens: no client work shown as screenshots", () => {
  for (const s of SLIDES) if (s.kind === "image") expect(s.src).toMatch(/^\/work\/cortex\/(welcome|discovery|lens|flows)\.jpg$/);
});

test("the arrows go round and round", () => {
  const n = SLIDES.length;
  expect(nextSlide(0, 1)).toBe(1);
  expect(nextSlide(0, -1)).toBe(n - 1);
  expect(nextSlide(n - 1, 1)).toBe(0);
});
