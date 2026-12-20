import { LOOP, REST, dotOpacity, dotTime, softness, square } from "./focus-name-math";

const N = 14; // letters in "Arij Ben Hammadi"

test("the whole name starts blurred, the first letter included, and sharpens from the first to the last", () => {
  for (let i = 0; i < N; i++) expect(softness(0, i)).toBe(1);
  expect(softness(0.9, 0)).toBeLessThan(softness(0.9, 1));
  expect(softness(0.9, 1)).toBeLessThan(softness(0.9, 3));
  expect(softness(0.9, N - 1)).toBe(1);
});

test("every letter is sharp from the dot's landing until the rest ends, boundary included", () => {
  for (let i = 0; i < N; i++) {
    expect(softness(dotTime(N), i)).toBeLessThan(0.01);
    expect(softness(REST, i)).toBe(0);
    expect(softness(REST + 0.1, i)).toBeGreaterThan(0);
  }
});

test("the end of the loop looks like its start, so it repeats without a jump", () => {
  for (let i = 0; i < N; i++) expect(softness(LOOP, i)).toBe(softness(0, i));
  expect(dotOpacity(LOOP, N)).toBe(dotOpacity(0, N));
  expect(square(LOOP, N).opacity).toBe(square(0, N).opacity);
});

test("the square goes from the first letter to the last, then hands over to the dot", () => {
  expect(square(0, N)).toEqual({ at: 0, toDot: 0, opacity: 0 });
  expect(square(1.9, N)).toMatchObject({ at: N - 1, opacity: 1 });
  expect(square(dotTime(N) - 0.01, N).opacity).toBe(1);
  expect(square(dotTime(N), N)).toEqual({ at: N - 1, toDot: 1, opacity: 0 });
  expect(dotOpacity(dotTime(N) - 0.01, N)).toBe(0);
  expect(dotOpacity(dotTime(N), N)).toBeGreaterThan(0.99);
});
