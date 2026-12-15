import { PULL_DURATION, arrivePose, cardArrival, lensMask, pullFrame } from "./focus-pull";
import { pullClock } from "./pull-clock";

test("about three seconds, no longer", () => {
  expect(PULL_DURATION).toBeLessThanOrEqual(3.2);
  expect(pullFrame(PULL_DURATION - 0.01).done).toBe(false);
  expect(pullFrame(PULL_DURATION).done).toBe(true);
});

test("first frame is soft: the name blurred, the mist whole, nothing settled", () => {
  const f = pullFrame(0);
  expect(f.nameBlur).toBe(8);
  expect(f.nameLens).toBe(0);
  expect(f.mistLens).toBe(0);
  expect(f.nameOut).toBe(0);
  expect(f.landed).toBe(false);
  expect(f.logo).toBe(false);
});

test("the name is sharp before the mist has finished clearing, and leaves after", () => {
  const sharp = pullFrame(1.35);
  expect(sharp.nameBlur).toBe(0);
  expect(sharp.mistLens).toBeLessThan(1);
  expect(sharp.nameOut).toBe(0);
  expect(pullFrame(2.1).mistLens).toBe(1);
  expect(pullFrame(2.7).nameOut).toBe(1);
});

test("the hero lands, then the logo shows, then the caption rises", () => {
  expect(pullFrame(1.5).landed).toBe(true);
  expect(pullFrame(1.9).logo).toBe(false);
  expect(pullFrame(1.95).logo).toBe(true);
  expect(pullFrame(2.25).caption).toBe(0);
  expect(pullFrame(3.0).caption).toBe(1);
});

test("never goes backwards", () => {
  let last = pullFrame(0);
  for (let t = 0.05; t <= PULL_DURATION; t += 0.05) {
    const f = pullFrame(t);
    expect(f.nameLens).toBeGreaterThanOrEqual(last.nameLens);
    expect(f.mistLens).toBeGreaterThanOrEqual(last.mistLens);
    expect(f.nameBlur).toBeLessThanOrEqual(last.nameBlur);
    last = f;
  }
});

test("cards arrive middle first, neighbours a beat later, all settled by the end", () => {
  expect(cardArrival(0.8, 0)).toBe(0);
  expect(cardArrival(1.5, 0)).toBeGreaterThan(cardArrival(1.5, 1));
  expect(cardArrival(1.5, 1)).toBeGreaterThan(cardArrival(1.5, 2));
  expect(cardArrival(1.5, -1)).toBe(cardArrival(1.5, 1)); // the same both sides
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
  expect(start.opacity).toBeGreaterThan(0); // a soft composition, not an empty screen
  // further from the middle starts deeper
  expect(arrivePose(0, 2).y).toBeGreaterThan(start.y);
  expect(arrivePose(0, 2).scale).toBeLessThan(start.scale);
});

test("the lens mask: all `ahead` at the start, all `behind` at the end", () => {
  expect(lensMask(0, "transparent", "#000")).toBe("linear-gradient(90deg, transparent -30.0%, #000 0.0%)");
  expect(lensMask(1, "transparent", "#000")).toBe("linear-gradient(90deg, transparent 100.0%, #000 130.0%)");
});

test("the shared clock is null unless the pull is playing", () => {
  expect(pullClock.elapsed(1000)).toBeNull();
  pullClock.start(1000);
  expect(pullClock.elapsed(1500)).toBeCloseTo(0.5);
  pullClock.stop();
  expect(pullClock.elapsed(2000)).toBeNull();
});
