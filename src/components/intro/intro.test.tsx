import { act, fireEvent, render, screen } from "@testing-library/react";
import type { IntroMode } from "./intro-state";
import { Intro } from "./intro";
import { ENTER_DURATION, INTRO_DURATION, LIT_HOLD } from "./timeline";

const skip = vi.fn();
const fail = vi.fn();
let mode: IntroMode | null = "play";

vi.mock("./intro-state", () => ({
  useIntroMode: () => ({ mode, skip, fail }),
}));

// The real scene needs WebGPU; tests use a stub with the same test id.
vi.mock("next/dynamic", () => ({
  default: () =>
    function SceneStub() {
      return <div data-testid="intro-scene" />;
    },
}));

let reducedMotion = false;

beforeEach(() => {
  skip.mockClear();
  fail.mockClear();
  mode = "play";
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
/** Loader fills, holds lit, then the handoff plays: each stage starts after the last renders. */
const landAll = () => {
  wait(INTRO_DURATION);
  wait(LIT_HOLD);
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

test("name is a hidden heading and the tagline is readable on first render", () => {
  mode = null;
  render(<Intro />);
  expect(screen.getByRole("heading", { name: "Arij Ben Hammadi" })).toHaveClass("sr-only");
  expect(screen.getByText("Designing with clarity")).toBeInTheDocument();
  expect(document.querySelector("p[aria-label]")).toBeNull();
});

describe("percentage loader", () => {
  test("starts at 0% as a labelled progress bar", () => {
    render(<Intro />);
    expect(loader()).toHaveAttribute("aria-valuenow", "0");
    expect(loader()).toHaveAttribute("aria-valuemin", "0");
    expect(loader()).toHaveAttribute("aria-valuemax", "100");
    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  test("no scroll hint and no Enter button: it goes in on its own", () => {
    render(<Intro />);
    expect(screen.queryByText("Scroll")).toBeNull();
    wait(INTRO_DURATION);
    expect(screen.queryByRole("button", { name: /enter/i })).toBeNull();
  });

  test("at 100% it lights up in the accent", () => {
    render(<Intro />);
    wait(INTRO_DURATION);
    expect(loader()).toHaveAttribute("aria-valuenow", "100");
    expect(loader()).toHaveClass("intro-lit", "text-neutral-950");
    // The accent is the bar and glow; small text stays near-black for AA on the light scene
    expect(loader()!.querySelector(".bg-brand")).not.toBeNull();
    // Nothing left to skip
    expect(screen.queryByRole("button", { name: "Skip intro" })).toBeNull();
  });

  test.each(["end", "fallback"] as const)("still runs in %s mode (seen this visit, or no WebGPU)", (m) => {
    mode = m;
    render(<Intro />);
    expect(loader()).toHaveAttribute("aria-valuenow", "0");
  });
});

describe("landing", () => {
  test("once lit it goes straight in, quickly: intro removed, hero focused", () => {
    render(<WithHero />);
    wait(INTRO_DURATION);
    wait(LIT_HOLD);
    expect(skip).toHaveBeenCalled(); // remembered for this visit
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
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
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

  test("reduced motion: no animation, straight in", () => {
    reducedMotion = true;
    mode = "fallback";
    render(<WithHero />);
    wait(0);
    wait(0);
    expect(intro()).toBeNull();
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

  test("clicking the background doesn't skip (only the button does)", () => {
    render(<WithHero />);
    act(() => {
      fireEvent.click(screen.getByTestId("intro-scene"));
    });
    expect(skip).not.toHaveBeenCalled();
  });
});

test("fallback mode (no WebGPU, reduced motion) shows a still glass shape, not the scene", () => {
  mode = "fallback";
  render(<Intro />);
  expect(screen.getByTestId("intro-fallback")).toHaveAttribute("aria-hidden", "true");
  expect(screen.queryByTestId("intro-scene")).toBeNull();
});

test("the glass fractal replaces the square and the background photo", () => {
  render(<Intro />);
  expect(screen.getByTestId("intro-scene")).toBeInTheDocument();
  expect(document.querySelector('img[src*="intro-bg"]')).toBeNull();
});

test("clicking the glass scene never skips the intro", () => {
  render(<Intro />);
  act(() => {
    fireEvent.click(screen.getByTestId("intro-scene"));
  });
  expect(skip).not.toHaveBeenCalled();
});
