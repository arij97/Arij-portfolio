import { act, fireEvent, render, screen } from "@testing-library/react";
import { Intro } from "./intro";
import { PULL_DURATION } from "./focus-pull";
import { pullClock } from "./pull-clock";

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
/** Long enough for the pull to end on its own, even if no frame ever ran */
const landAll = () => wait(PULL_DURATION + 0.5);

/** The hero the visitor lands on (rendered by the page, outside Intro). */
function WithHero() {
  return (
    <>
      <Intro />
      <section id="hero" tabIndex={-1} aria-label="Hero" />
    </>
  );
}

test("it opens on blurry vision; no name animation; all decorative (the h1 lives in the hero)", () => {
  render(<Intro />);
  expect(
    screen.getByText((_, el) => el?.tagName === "P" && el.textContent?.replace(/\u00a0/g, " ") === "Blurry vision ?"),
  ).toBeInTheDocument();
  expect(screen.queryByText(/Arij/)).toBeNull();
  expect(intro()).toHaveAttribute("aria-hidden", "true");
  expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  expect(document.querySelector("img")).toBeNull();
});

test("a focus reading, not a loader: decorative 'Focus 00%', no progress bar, no Skip button", () => {
  render(<Intro />);
  const reading = screen.getByText((_, el) => el?.tagName === "P" && el.textContent === "Focus 00%");
  expect(reading.closest("[aria-hidden='true']")).not.toBeNull();
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(screen.queryByRole("button", { name: /skip/i, hidden: true })).toBeNull();
});

test("not a gate: the page scrolls and takes clicks from the start", () => {
  render(<WithHero />);
  expect(document.documentElement.style.overflow).toBe("");
  expect(intro()!.className).toContain("pointer-events-none");
});

test("ends on its own in about two seconds: removed, hero landed, logo and Skip to content shown", () => {
  render(<WithHero />);
  expect(screen.queryByRole("link", { name: "Arij Ben Hammadi, home" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Skip to content" })).toBeNull();
  landAll();
  expect(intro()).toBeNull();
  expect(document.documentElement).toHaveAttribute("data-landed");
  expect(screen.getByRole("link", { name: "Arij Ben Hammadi, home" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#hero");
});

test("doesn't take focus or scroll the page when it ends", () => {
  render(<WithHero />);
  landAll();
  expect(screen.getByRole("region", { name: "Hero" })).not.toHaveFocus();
});

test("shares its clock with the hero cards while it plays, and stops it after", () => {
  render(<WithHero />);
  expect(pullClock.elapsed(performance.now())).not.toBeNull();
  landAll();
  expect(pullClock.elapsed(performance.now())).toBeNull();
});

describe("any input jumps to the end", () => {
  test.each([
    ["a key (Esc)", () => fireEvent.keyDown(window, { key: "Escape" })],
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
  });
});

test("reduced motion: no intro at all", () => {
  reducedMotion = true;
  render(<WithHero />);
  expect(intro()).toBeNull();
  expect(screen.queryByText(/blurry/i)).toBeNull();
  expect(screen.getByRole("link", { name: "Arij Ben Hammadi, home" })).toBeInTheDocument();
});

test("arriving on a #link (e.g. #work): no intro, the page goes straight there", () => {
  window.history.replaceState(null, "", "/#work");
  render(<WithHero />);
  expect(intro()).toBeNull();
});
