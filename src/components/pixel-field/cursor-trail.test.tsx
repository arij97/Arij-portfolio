import { render, screen } from "@testing-library/react";
import { AXON_POINTS, CursorTrail, NEURON_OPACITY, SOMA_RADIUS } from "./cursor-trail";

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

test("subtle: the neuron's lines never go past 60% opacity", () => {
  expect(NEURON_OPACITY).toBeLessThanOrEqual(0.6);
});

test("small: a cell body of a few px round the cursor, and a short axon", () => {
  expect(SOMA_RADIUS).toBeGreaterThanOrEqual(3);
  expect(SOMA_RADIUS).toBeLessThanOrEqual(8);
  expect(AXON_POINTS).toBeLessThanOrEqual(24);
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
