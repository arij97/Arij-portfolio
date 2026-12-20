import { act, fireEvent, render, screen } from "@testing-library/react";
import { Intro } from "./intro";
import { INTRO_S, LAND_S } from "./intro-timeline";

let reducedMotion = false;

beforeEach(() => {
  reducedMotion = false;
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.landed;
  window.history.replaceState(null, "", "/");
});

const wait = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000 + 20));
const intro = () => screen.queryByTestId("intro");

/** The hero the visitor lands on (rendered by the page, outside Intro). */
function WithHero() {
  return (
    <>
      <Intro />
      <section id="hero" tabIndex={-1} aria-label="Hero" />
    </>
  );
}

test("it opens on the logo's shapes and nothing else: decorative, see-through, no card, no grid, no button, no text", () => {
  render(<WithHero />);
  expect(intro()).toHaveAttribute("aria-hidden", "true");
  expect(intro()!.className).toContain("pointer-events-none");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("button", { name: /flip|skip/i, hidden: true })).toBeNull();
  expect(screen.queryByTestId("intro-grid")).toBeNull();
  expect(intro()!.textContent).toBe("");
  expect(screen.getByTestId("logo-intro-canvas")).toBeInTheDocument();
});

test("the overlay is the page's own grey, so the last frame is the landing page and nothing has to fade", () => {
  render(<WithHero />);
  expect(intro()!.className).toContain("bg-[#e9e9e9]");
});

test("the page is handed over just before the end (headline can start, nav shows), and the intro is gone at 4.5 s", () => {
  render(<WithHero />);
  expect(screen.queryByRole("link", { name: "Skip to content" })).toBeNull();
  expect(document.documentElement).not.toHaveAttribute("data-landed");
  wait(LAND_S);
  expect(document.documentElement).toHaveAttribute("data-landed");
  expect(intro()).not.toBeNull(); // still playing its last beat
  wait(INTRO_S - LAND_S + 0.2);
  expect(intro()).toBeNull();
  expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#hero");
});

test("it is short: done within five seconds, even if no frame ever ran", () => {
  render(<WithHero />);
  wait(5);
  expect(intro()).toBeNull();
});

describe("any input jumps to the end", () => {
  test.each([
    ["a key (Esc)", () => fireEvent.keyDown(window, { key: "Escape" })],
    ["any other key", () => fireEvent.keyDown(window, { key: "a" })],
    ["a scroll wheel", () => fireEvent.wheel(window)],
    ["a click or tap", () => fireEvent.pointerDown(window)],
    ["a touch", () => fireEvent.touchStart(window)],
  ])("%s", (_, input) => {
    render(<WithHero />);
    act(() => {
      input();
    });
    expect(intro()).toBeNull();
    expect(document.documentElement).toHaveAttribute("data-landed");
    expect(screen.getByRole("link", { name: "Arij Ben Hammadi, home" })).toBeInTheDocument();
  });
});

test("reduced motion: no intro at all", () => {
  reducedMotion = true;
  render(<WithHero />);
  expect(intro()).toBeNull();
  expect(document.documentElement).toHaveAttribute("data-landed");
  expect(screen.getByRole("link", { name: "Arij Ben Hammadi, home" })).toBeInTheDocument();
});

test("arriving on a #link (e.g. #work): no intro, the page goes straight there", () => {
  window.history.replaceState(null, "", "/#work");
  render(<WithHero />);
  expect(intro()).toBeNull();
});
