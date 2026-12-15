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
const steps = () =>
  [...screen.getByRole("list", { name: "How I work" }).children].filter((el) => el.tagName === "LI") as HTMLElement[];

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

  test("scrolling a step into the middle pulls focus to it, and the path fills up to it", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const reach = stubObserver();
    render(<Approach />);
    reach(steps()[2]);
    expect(steps().map((s) => s.dataset.active)).toEqual(["false", "false", "true", "false", "false"]);
    expect(screen.getByTestId("approach-path")).toHaveAttribute("data-step", "2");
    // Steps already walked are marked as passed
    expect(steps().map((s) => s.dataset.passed)).toEqual(["true", "true", "true", "false", "false"]);
  });

  test("reduced motion: no focus pull, all five sharp", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    stubObserver();
    render(<Approach />);
    expect(section()).not.toHaveAttribute("data-pull");
  });

  test("the path is decorative, and the focus square rides on it", () => {
    render(<Approach />);
    const path = screen.getByTestId("approach-path");
    expect(path).toHaveAttribute("aria-hidden", "true");
    expect(path.querySelector('[data-testid="approach-marker"]')).not.toBeNull();
  });
});

describe("a red path that stands out", () => {
  test("each step's number sits in its card, next to the title: big, red, decorative", () => {
    render(<Approach />);
    steps().forEach((li, i) => {
      const n = li.querySelector(".approach-card [data-station]")!;
      expect(n.nextElementSibling?.tagName).toBe("H3");
      expect(n).toHaveTextContent(String(i + 1).padStart(2, "0"));
      expect(n).toHaveAttribute("aria-hidden", "true");
      expect(n.className).toContain("text-brand");
      expect(n.className).toMatch(/text-6xl|text-7xl/);
    });
  });

  test("each step's content sits in a card (raised when in focus, by CSS)", () => {
    render(<Approach />);
    for (const li of steps()) expect(li.querySelector(".approach-card")).not.toBeNull();
  });

  test("less empty space: tighter gaps between steps", () => {
    render(<Approach />);
    const list = screen.getByRole("list", { name: "How I work" });
    expect(list.className).not.toContain("md:gap-28");
    expect(list.parentElement!.className).not.toContain("md:py-[20vh]");
    // The list holds only its steps
    expect([...list.children].every((el) => el.tagName === "LI")).toBe(true);
  });
});

describe("motion, in our style (all tied to the scroll or the step in focus)", () => {
  test("a decorative focus gauge: 'Step 01 / 05' and five pills, lit up to the step in focus", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const reach = stubObserver();
    render(<Approach />);
    const gauge = screen.getByTestId("approach-gauge");
    expect(gauge).toHaveAttribute("aria-hidden", "true");
    expect(gauge.querySelector("p")!.textContent!.replace(/\s+/g, " ").trim()).toBe("Step 01 / 05");
    const lit = () => [...gauge.querySelectorAll(".approach-pill")].map((p) => p.getAttribute("data-lit"));
    expect(lit()).toEqual(["true", "false", "false", "false", "false"]);
    reach(steps()[3]);
    expect(gauge.querySelector("p")!.textContent!.replace(/\s+/g, " ").trim()).toBe("Step 04 / 05");
    expect(lit()).toEqual(["true", "true", "true", "true", "false"]);
  });

  test("each step's number sits in a clipped station, ready to roll up into place", () => {
    render(<Approach />);
    steps().forEach((li, i) => {
      const station = li.querySelector("[data-station]")!;
      expect(station.className).toContain("overflow-hidden");
      expect(station.querySelector(".approach-roll")).toHaveTextContent(String(i + 1).padStart(2, "0"));
    });
  });

  test("the proof chips know their order, so they come into focus one after another", () => {
    render(<Approach />);
    const chips = [...steps()[1]!.querySelectorAll<HTMLElement>(".approach-chip")];
    expect(chips.map((c) => c.style.getPropertyValue("--i"))).toEqual(["0", "1", "2"]);
  });
});
