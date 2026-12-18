import { landing } from "./throw";

test("the six cards spread across the whole table in two rows of three, barely tilted", () => {
  const n = 6;
  const spots = Array.from({ length: n }, (_, k) => landing(k, n));
  expect(new Set(spots.map((s) => Math.sign(Math.round(s.y))))).toEqual(new Set([-1, 1])); // two rows
  expect(Math.min(...spots.map((s) => s.x))).toBeLessThan(-30); // out to the left…
  expect(Math.max(...spots.map((s) => s.x))).toBeGreaterThan(30); // …and the right
  for (const s of spots) expect(s.rotate).toBe(0); // straight
  // the rows line up exactly
  expect(new Set(spots.map((s) => s.y)).size).toBe(2);
  // no two land on top of each other
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) expect(Math.hypot(spots[i]!.x - spots[j]!.x, spots[i]!.y - spots[j]!.y)).toBeGreaterThan(25);
  expect(landing(2, 6)).toEqual(landing(2, 6)); // the same every visit
});

test("a small turn on the way, alternating, never a spin", () => {
  expect(Math.sign(landing(0, 6).spin)).toBe(-Math.sign(landing(1, 6).spin));
  expect(Math.abs(landing(0, 6).spin)).toBeLessThanOrEqual(20);
});

test("the sides fill first; the middle column, over the deck, comes last", () => {
  const xs = Array.from({ length: 6 }, (_, k) => landing(k, 6).x);
  for (const x of xs.slice(0, 4)) expect(Math.abs(x)).toBeGreaterThan(30);
  for (const x of xs.slice(4)) expect(x).toBe(0);
});
