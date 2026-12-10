import { act, render, screen, within } from "@testing-library/react";
import { STEPS } from "./approach-data";
import { Approach } from "./approach";

afterEach(() => vi.unstubAllGlobals());

/** Fake IntersectionObserver: remembers each step's callback so a test can "scroll" to it. */
function stubObserver() {
  const watchers = new Map<Element, (hit: boolean) => void>();
  class FakeIO {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(el: Element) {
      watchers.set(el, (hit) =>
        this.cb([{ isIntersecting: hit, target: el } as IntersectionObserverEntry], this as never),
      );
    }
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", FakeIO);
  return (el: Element) => act(() => watchers.get(el)?.(true));
}

const section = () => screen.getByRole("region", { name: "Approach" });
/** The five steps (direct children only, not their proof tags) */
const steps = () => [...screen.getByRole("list", { name: "How I work" }).children] as HTMLElement[];

test("the #approach anchor the nav links to, with its own heading", () => {
  render(<Approach />);
  expect(section()).toHaveAttribute("id", "approach");
});

test("five steps, in order, as an ordered list", () => {
  render(<Approach />);
  const list = screen.getByRole("list", { name: "How I work" });
  expect(list.tagName).toBe("OL");
  expect(steps().map((li) => within(li).getByRole("heading", { level: 3 }).textContent)).toEqual([
    "Understand the problem",
    "Explore possibilities",
    "Design the experience",
    "Prototype and experiment",
    "Build and refine",
  ]);
});

test("each step says how, with proof from the work", () => {
  render(<Approach />);
  steps().forEach((li, i) => {
    expect(within(li).getByText(STEPS[i].line)).toBeInTheDocument();
    for (const p of STEPS[i].proof) expect(within(li).getByText(p)).toBeInTheDocument();
  });
});

test("AI-native workflow is named in the intro and the prototyping step", () => {
  render(<Approach />);
  expect(within(section()).getByText(/with AI in the loop/)).toBeInTheDocument();
  expect(within(steps()[3]).getByText("Claude, Cursor")).toBeInTheDocument();
});

describe("focus pull: only the step in the middle of the screen is sharp", () => {
  test("no JS or no observer: every step is simply sharp", () => {
    render(<Approach />);
    expect(section()).not.toHaveAttribute("data-pull");
  });

  test("with motion allowed, the first step starts in focus", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    stubObserver();
    render(<Approach />);
    expect(section()).toHaveAttribute("data-pull", "on");
    expect(steps().map((s) => s.dataset.active)).toEqual(["true", "false", "false", "false", "false"]);
  });

  test("scrolling a step into the middle pulls focus to it, and the marker follows", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const reach = stubObserver();
    render(<Approach />);
    reach(steps()[2]);
    expect(steps().map((s) => s.dataset.active)).toEqual(["false", "false", "true", "false", "false"]);
    expect(screen.getByTestId("approach-marker").style.getPropertyValue("--step")).toBe("2");
  });

  test("reduced motion: no focus pull, all five sharp", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    stubObserver();
    render(<Approach />);
    expect(section()).not.toHaveAttribute("data-pull");
  });

  test("the rail and its square marker are decorative", () => {
    render(<Approach />);
    expect(screen.getByTestId("approach-marker").closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
