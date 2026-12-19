import { act, fireEvent, render, screen } from "@testing-library/react";
import { Intro } from "./intro";
import { AUTO_FLIP_S, REVEAL_S } from "./intro-grid";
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
const flipCard = () => fireEvent.click(screen.getByRole("button", { name: /flip the card/i }));
/** Long enough for the reveal to end on its own, even if no frame ever ran */
const revealAll = () => wait(REVEAL_S + 0.5);

/** The hero the visitor lands on (rendered by the page, outside Intro). */
function WithHero() {
  return (
    <>
      <main>
        <Intro />
        <section id="hero" tabIndex={-1} aria-label="Hero" />
      </main>
    </>
  );
}

test("it opens on a grid of cells with labels, and one card to flip: no eyes, no focus readout", () => {
  render(<WithHero />);
  expect(intro()).toHaveAttribute("role", "dialog");
  expect(screen.getByTestId("intro-grid")).toHaveAttribute("aria-hidden", "true");
  expect(screen.getAllByText("Research").length).toBeGreaterThan(0);
  expect(screen.getByText("User analysis")).toBeInTheDocument();
  expect(screen.queryByTestId("intro-eyes")).toBeNull();
  expect(screen.queryByText(/focus 0/i)).toBeNull();
});

test("the card shows no name: its face is two blinking eyes, and the button is still named for what it does", () => {
  render(<WithHero />);
  const card = screen.getByRole("button", { name: /flip the card/i });
  expect(card).not.toHaveTextContent(/Hammadi|Arij/i);
});

test("the card is a real button with a name; Skip intro is a button too", () => {
  render(<WithHero />);
  expect(screen.getByRole("button", { name: "Flip the card to enter the portfolio" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Skip intro" })).toBeInTheDocument();
});

test("a gate: it waits for the flip, and the page behind is inert until it is gone", () => {
  render(<WithHero />);
  wait(AUTO_FLIP_S - 2);
  expect(intro()).not.toBeNull();
  expect(screen.getByRole("region", { name: "Hero", hidden: true })).toHaveAttribute("inert");
});

test("flipping the card plays the reveal: cover fades, hero lands, logo and Skip to content show, clock shared then stopped", () => {
  render(<WithHero />);
  expect(screen.queryByRole("link", { name: "Skip to content" })).toBeNull();
  flipCard();
  expect(pullClock.elapsed(performance.now())).not.toBeNull();
  revealAll();
  expect(intro()).toBeNull();
  expect(document.documentElement).toHaveAttribute("data-landed");
  expect(pullClock.elapsed(performance.now())).toBeNull();
  expect(screen.getByRole("link", { name: "Arij Ben Hammadi, home" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#hero");
  expect(screen.getByRole("region", { name: "Hero" })).not.toHaveAttribute("inert");
});

test("with no click at all, the card flips itself (nothing waits forever)", () => {
  render(<WithHero />);
  wait(AUTO_FLIP_S);
  expect(pullClock.elapsed(performance.now())).not.toBeNull();
  revealAll();
  expect(intro()).toBeNull();
});

test("the flip is automatic: moving the pointer around doesn't hold it off", () => {
  render(<WithHero />);
  wait(AUTO_FLIP_S - 1);
  act(() => {
    fireEvent.pointerMove(window);
  });
  wait(1);
  expect(pullClock.elapsed(performance.now())).not.toBeNull();
});

test("a short beat: the card turns by itself in about three seconds", () => {
  expect(AUTO_FLIP_S).toBeGreaterThanOrEqual(2);
  expect(AUTO_FLIP_S).toBeLessThanOrEqual(4);
});

describe("Skip intro, Esc and a scroll jump straight to the page", () => {
  test.each([
    ["the Skip intro button", () => fireEvent.click(screen.getByRole("button", { name: "Skip intro" }))],
    ["a key (Esc)", () => fireEvent.keyDown(window, { key: "Escape" })],
    ["a scroll wheel", () => fireEvent.wheel(window)],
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
  expect(screen.getByRole("link", { name: "Arij Ben Hammadi, home" })).toBeInTheDocument();
});

test("arriving on a #link (e.g. #work): no intro, the page goes straight there", () => {
  window.history.replaceState(null, "", "/#work");
  render(<WithHero />);
  expect(intro()).toBeNull();
});
