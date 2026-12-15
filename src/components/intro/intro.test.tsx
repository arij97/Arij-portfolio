import { act, fireEvent, render, screen } from "@testing-library/react";
import { Intro } from "./intro";
import { ENTER_DURATION, INTRO_DURATION, REDUCED_HOLD } from "./wipe";

let reducedMotion = false;

beforeEach(() => {
  reducedMotion = false;
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.documentElement.style.overflow = "";
  delete document.documentElement.dataset.landed;
});

const wait = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000 + 20));
const intro = () => screen.queryByRole("region", { name: "Introduction" });
/** The wipe runs to 100%, then the handoff plays: each stage starts after the last renders. */
const landAll = () => {
  wait(INTRO_DURATION);
  wait(ENTER_DURATION);
};
const loader = () => screen.queryByRole("progressbar", { name: "Loading" });

/** The hero the visitor lands on (rendered by the page, outside Intro). */
function WithHero() {
  return (
    <>
      <Intro />
      <section id="hero" tabIndex={-1} aria-label="Hero" />
    </>
  );
}

test("asks the question over misted glass; the page's h1 lives in the hero", () => {
  render(<Intro />);
  expect(screen.getByText((_, el) => el?.tagName === "P" && el.textContent === "Your vision is blurry?")).toBeInTheDocument();
  expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  expect(screen.getByTestId("intro-scene")).toHaveAttribute("aria-hidden", "true");
});

test("the mist is cut by a mask, and nothing behind it is a picture", () => {
  render(<Intro />);
  expect(document.getElementById("intro-wipe")?.tagName.toLowerCase()).toBe("mask");
  expect(document.querySelector("img")).toBeNull();
});

test("once in, a Skip to content link leads keyboard users past the nav (WCAG 2.4.1)", () => {
  render(<WithHero />);
  expect(screen.queryByRole("link", { name: "Skip to content" })).toBeNull();
  landAll();
  expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#hero");
});

describe("counter", () => {
  test("starts at 00% as a labelled progress bar", () => {
    render(<Intro />);
    expect(loader()).toHaveAttribute("aria-valuenow", "0");
    expect(loader()).toHaveAttribute("aria-valuemin", "0");
    expect(loader()).toHaveAttribute("aria-valuemax", "100");
    expect(screen.getByText("00%")).toBeInTheDocument();
  });

  test("reaches 100%, then goes in on its own (no Enter button)", () => {
    render(<WithHero />);
    wait(INTRO_DURATION);
    expect(loader()).toHaveAttribute("aria-valuenow", "100");
    expect(screen.queryByRole("button", { name: /enter/i })).toBeNull();
    expect(screen.queryByRole("button", { name: "Skip intro" })).toBeNull(); // handoff started
  });
});

describe("landing", () => {
  test("at 100% it goes straight in: intro removed, hero focused", () => {
    render(<WithHero />);
    wait(INTRO_DURATION);
    expect(intro()).toBeInTheDocument(); // handoff playing
    wait(ENTER_DURATION);
    expect(intro()).toBeNull();
    expect(screen.getByRole("region", { name: "Hero" })).toHaveFocus();
    // The hero's own arrival animation can start now
    expect(document.documentElement).toHaveAttribute("data-landed");
  });

  test("scrolling is blocked during the intro and comes back after", () => {
    render(<WithHero />);
    expect(document.documentElement.style.overflow).toBe("hidden");
    landAll();
    expect(document.documentElement.style.overflow).toBe("");
  });

  test("once gone, scrolling back up never brings it back", () => {
    render(<WithHero />);
    landAll();
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(intro()).toBeNull();
    expect(screen.queryByTestId("intro-scene")).toBeNull();
  });

  test("the logo shows once you're in", () => {
    render(<WithHero />);
    expect(screen.queryByRole("link", { name: "Arij Ben Hammadi, home" })).toBeNull();
    landAll();
    expect(screen.getByRole("link", { name: "Arij Ben Hammadi, home" })).toBeInTheDocument();
  });

  test("reduced motion: no wipe; the line shows for a moment, then the mist simply goes", () => {
    reducedMotion = true;
    render(<WithHero />);
    wait(0.5);
    expect(screen.getByText((_, el) => el?.tagName === "P" && el.textContent === "Your vision is blurry?")).toBeInTheDocument();
    wait(REDUCED_HOLD);
    expect(intro()).toBeNull();
    expect(screen.getByRole("region", { name: "Hero" })).toHaveFocus();
  });
});

describe("skipping", () => {
  test("Skip intro is focusable and goes straight in", () => {
    render(<WithHero />);
    const skipButton = screen.getByRole("button", { name: "Skip intro" });
    act(() => skipButton.focus());
    expect(skipButton).toHaveFocus();
    act(() => {
      fireEvent.click(skipButton);
    });
    wait(ENTER_DURATION);
    expect(intro()).toBeNull();
  });

  test("Esc skips too", () => {
    render(<WithHero />);
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    wait(ENTER_DURATION);
    expect(intro()).toBeNull();
  });

  test("clicking the mist doesn't skip (only the button does)", () => {
    render(<WithHero />);
    act(() => {
      fireEvent.click(screen.getByTestId("intro-scene"));
    });
    wait(0.5);
    expect(intro()).toBeInTheDocument();
  });
});
