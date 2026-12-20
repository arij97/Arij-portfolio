import { clamp, endCamera, FOV, isWide, SITTER, type View } from "./room-path";

const desktop: View = { w: 1440, h: 900, top: 76, words: 520 };
const phone: View = { w: 375, h: 667, top: 76, words: 380 };

test("clamp holds at its edges", () => {
  expect(clamp(-0.01)).toBe(0);
  expect(clamp(1.01)).toBe(1);
  expect(clamp(0.4)).toBe(0.4);
});

test("a screen is wide when it is clearly wider than tall", () => {
  expect(isWide(desktop)).toBe(true);
  expect(isWide(phone)).toBe(false);
  expect(isWide({ w: 1000, h: 900 })).toBe(false);
});

test("on a wide screen the camera rests to one side, so Arij sits beside the words", () => {
  const c = endCamera(desktop);
  expect(c.x).toBeLessThan(0);
  expect(c.z).toBeGreaterThan(5);
});

test("on a phone Arij fits whole between the header and the words", () => {
  const c = endCamera(phone);
  expect(c.x).toBe(0);
  // the visible height at her distance, for the room between the header and the words
  const room = phone.words - phone.top - 16;
  const visible = 2 * c.z * Math.tan((FOV / 2) * (Math.PI / 180));
  const px = (SITTER.h / visible) * phone.h;
  expect(px).toBeLessThanOrEqual(room + 1);
});

test("a short room still gets a camera far enough back to see her", () => {
  expect(endCamera({ ...phone, words: 100 }).z).toBeGreaterThanOrEqual(5);
});
