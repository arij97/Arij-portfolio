import { CAM, STILL_P, cameraZ, floatPose, lean, pinProgress, walkProgress } from "./hero-room-math";

test("pinned: progress runs 0 → 1 over the scroll the section has beyond one screen", () => {
  // a section 2.1 screens tall on a 900 px screen: 990 px of pinned scroll
  expect(pinProgress(0, 1890, 900)).toBe(0);
  expect(pinProgress(-495, 1890, 900)).toBeCloseTo(0.5, 5);
  expect(pinProgress(-990, 1890, 900)).toBe(1);
  expect(pinProgress(-2000, 1890, 900)).toBe(1); // scrolled past: stays at the end
  expect(pinProgress(300, 1890, 900)).toBe(0); // not reached: stays at the start
});

test("on a phone the hero isn't pinned: null, and the room moves only a little as it scrolls past", () => {
  expect(pinProgress(0, 900, 900)).toBeNull();
  expect(walkProgress(0, 900)).toBeCloseTo(0.15, 5);
  expect(walkProgress(-900, 900)).toBeCloseTo(0.55, 5);
  expect(walkProgress(-5000, 900)).toBeCloseTo(0.55, 5);
});

test("the camera starts outside the room and ends near the back wall, easing in and out", () => {
  expect(cameraZ(0)).toBe(CAM.z0);
  expect(cameraZ(1)).toBeCloseTo(CAM.z1, 6);
  const zs = Array.from({ length: 11 }, (_, i) => cameraZ(i / 10));
  for (let i = 1; i < zs.length; i++) expect(zs[i]!).toBeLessThan(zs[i - 1]!); // always moving forward
  expect(zs[1]! - zs[0]!).toBeGreaterThan(zs[5]! - zs[4]!); // slow at the start: the steps are smaller there
  expect(CAM.z1).toBeGreaterThan(-12); // it never goes through the back wall
});

test("the still view for reduced motion is part way in", () => {
  expect(STILL_P).toBeGreaterThan(0);
  expect(STILL_P).toBeLessThan(1);
});

test("the pointer leans the view: 0 in the middle, ±1 at the edges, 0 when it's away", () => {
  expect(lean(500, 1000)).toBe(0);
  expect(lean(1000, 1000)).toBe(1);
  expect(lean(0, 1000)).toBe(-1);
  expect(lean(null, 1000)).toBe(0);
});

test("the logo floats and breathes a little, never far", () => {
  for (let t = 0; t < 60; t += 0.7) {
    const p = floatPose(t);
    expect(Math.abs(p.bob)).toBeLessThanOrEqual(0.12);
    expect(Math.abs(p.drift)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(p.puff - 1)).toBeLessThanOrEqual(0.025);
  }
});
