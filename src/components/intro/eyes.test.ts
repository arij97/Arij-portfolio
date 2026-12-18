import { EYES_S, gazeToward, glanceAt, openAt, stepGaze } from "./eyes";

test("they look around the room, then straight ahead before the square opens", () => {
  const seen = [0.4, 0.9, 1.2, 1.6, 2.0].map((t) => glanceAt(t));
  expect(new Set(seen.map((g) => `${g.x},${g.y}`)).size).toBe(5); // five different places
  expect(glanceAt(EYES_S)).toEqual({ x: 0, y: 0 });
});

test("they blink: shut for an instant, open the rest of the time", () => {
  expect(openAt(0.2)).toBe(1);
  expect(openAt(0.62)).toBe(0);
  expect(openAt(0.7)).toBeGreaterThan(0);
  expect(openAt(1.0)).toBe(1);
});

test("the gaze darts toward where it's looking, and the pointer can steer it", () => {
  let g = { x: 0, y: 0 };
  for (let i = 0; i < 20; i++) g = stepGaze(g, { x: 1, y: -1 }, 1 / 60);
  expect(g.x).toBeGreaterThan(0.9);
  expect(gazeToward(1000, 450, 1000, 900)).toEqual({ x: 1, y: 0 });
});
