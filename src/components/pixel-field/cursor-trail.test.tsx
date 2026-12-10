import { render, screen } from "@testing-library/react";
import { CursorTrail, TRAIL_OPACITY } from "./cursor-trail";
import { PixelField } from "./pixel-field";

const listeners = () => {
  const spy = vi.spyOn(window, "addEventListener");
  return () => spy.mock.calls.filter(([type]) => type === "pointermove").length;
};
// jsdom has no canvas 2D context: give the components a minimal one so their effects run.
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as never);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("decorative, fixed over the whole page, never blocks clicks", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  render(<CursorTrail />);
  const canvas = screen.getByTestId("cursor-trail");
  expect(canvas).toHaveAttribute("aria-hidden", "true");
  expect(canvas).toHaveClass("pointer-events-none", "fixed", "inset-0");
});

test("subtle: newest cells stay well under a quarter opacity", () => {
  expect(TRAIL_OPACITY).toBeLessThanOrEqual(0.25);
});

test("follows the mouse when motion is allowed", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const count = listeners();
  render(<CursorTrail />);
  expect(count()).toBe(1);
});

test("off with reduced motion: no pointer listener at all", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const count = listeners();
  render(<CursorTrail />);
  expect(count()).toBe(0);
});

test("the hero field no longer has its own trail (one cursor effect site-wide)", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const count = listeners();
  render(<PixelField />);
  expect(count()).toBe(0);
});
