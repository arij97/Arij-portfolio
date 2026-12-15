import {
  PULL_DURATION,
  arrivePose,
  cardArrival,
  lensHole,
  pullFrame,
} from "./focus-pull";
import { pullClock } from "./pull-clock";

test("about three seconds, no longer", () => {
  expect(PULL_DURATION).toBeLessThanOrEqual(3.2);
  expect(pullFrame(PULL_DURATION - 0.01).done).toBe(false);
  expect(pullFrame(PULL_DURATION).done).toBe(true);
});

test("it opens on blurry vision: the question huge, pale and blurred, the readout at 00%", () => {
  const f = pullFrame(0);
  expect(f.questionBlur).toBe(24);
  expect(f.questionOpacity).toBeCloseTo(0.15);
  expect(f.percent).toBe(0);
  expect(f.lens).toBe(0);
  expect(f.frame).toBe(0);
  expect(f.landed).toBe(false);
  expect(f.logo).toBe(false);
});

test("the readout is a focus reading: it hits 100% exactly as the question is sharp, then goes", () => {
  const sharp = pullFrame(1.2);
  expect(sharp.percent).toBe(100);
  expect(sharp.questionBlur).toBe(0);
  expect(sharp.questionOpacity).toBe(1);
  expect(sharp.lens).toBe(0); // the square opens only now
  expect(pullFrame(0.6).percent).toBe(50);
  expect(pullFrame(1.5).readout).toBe(0);
});

test("the focus square grows from the middle past the edges, its frame fading as it leaves", () => {
  expect(pullFrame(1.6).lens).toBeGreaterThan(0);
  expect(pullFrame(1.6).lens).toBeLessThan(1);
  expect(pullFrame(1.6).frame).toBe(1);
  expect(pullFrame(2.0).lens).toBe(1);
  expect(pullFrame(2.0).frame).toBe(0);
});

test("the hole: none at first; a centred square; past every edge at the end", () => {
  expect(lensHole(0, 1000, 600)).toContain("500.0px 300.0px"); // a point in the middle
  const half = lensHole(0.5, 1000, 600);
  expect(half).toContain("evenodd");
  expect(half).toContain("225.0px 25.0px"); // side 550, centred
  const full = lensHole(1, 1000, 600);
  expect(full).toContain("-50.0px -250.0px"); // side 1100: past the left and top edges
});

test("never goes backwards", () => {
  let last = pullFrame(0);
  for (let t = 0.05; t <= PULL_DURATION; t += 0.05) {
    const f = pullFrame(t);
    expect(f.focus).toBeGreaterThanOrEqual(last.focus);
    expect(f.percent).toBeGreaterThanOrEqual(last.percent);
    expect(f.lens).toBeGreaterThanOrEqual(last.lens);
    expect(f.questionBlur).toBeLessThanOrEqual(last.questionBlur);
    last = f;
  }
});

test("the hero lands as the square passes the edges, then the logo shows, then the caption rises", () => {
  expect(pullFrame(1.99).landed).toBe(false);
  expect(pullFrame(2.0).landed).toBe(true);
  expect(pullFrame(2.55).logo).toBe(false);
  expect(pullFrame(2.6).logo).toBe(true);
  expect(pullFrame(2.5).caption).toBe(0);
  expect(pullFrame(3.0).caption).toBe(1);
});

test("cards settle inside the opening square, middle first, all settled by the end", () => {
  expect(cardArrival(1.6, 0)).toBe(0);
  expect(cardArrival(2.2, 0)).toBeGreaterThan(cardArrival(2.2, 1));
  expect(cardArrival(2.2, 1)).toBeGreaterThan(cardArrival(2.2, 2));
  expect(cardArrival(2.2, -1)).toBe(cardArrival(2.2, 1)); // the same both sides
  expect(cardArrival(PULL_DURATION, 2)).toBe(1);
  expect(cardArrival(PULL_DURATION, 4)).toBe(1);
});

test("an arriving card is wider, lower, smaller and softer; settled it adds nothing", () => {
  expect(arrivePose(1, 2)).toEqual({ spread: 1, y: 0, scale: 1, blur: 0, opacity: 1 });
  const start = arrivePose(0, 0);
  expect(start.spread).toBeGreaterThan(1);
  expect(start.y).toBeGreaterThan(0);
  expect(start.scale).toBeLessThan(1);
  expect(start.blur).toBeGreaterThan(0);
  expect(start.opacity).toBeGreaterThan(0);
  expect(arrivePose(0, 2).y).toBeGreaterThan(start.y);
  expect(arrivePose(0, 2).scale).toBeLessThan(start.scale);
});

test("the shared clock is null unless the intro is playing", () => {
  expect(pullClock.elapsed(1000)).toBeNull();
  pullClock.start(1000);
  expect(pullClock.elapsed(1500)).toBeCloseTo(0.5);
  pullClock.stop();
  expect(pullClock.elapsed(2000)).toBeNull();
});
