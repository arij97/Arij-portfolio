import { render, screen, within } from "@testing-library/react";
import { STEPS } from "./approach-data";
import { Approach } from "./approach";

/** Reduced motion on (not pinned: the steps simply stack) or off (the pinned card track) */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") && reduced }));
afterEach(() => vi.unstubAllGlobals());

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
    expect(within(li).getByText(STEPS[i]!.line)).toBeInTheDocument();
    for (const p of STEPS[i]!.proof) expect(within(li).getByText(p)).toBeInTheDocument();
  });
});

test("AI-native workflow is named in the intro and the prototyping step", () => {
  render(<Approach />);
  expect(within(section()).getByText(/with AI in the loop/)).toBeInTheDocument();
  expect(within(steps()[3]!).getByText("Claude, Cursor")).toBeInTheDocument();
});

describe("the card track", () => {
  test("with motion it's pinned: a tall run the track sticks inside while the scroll moves it", () => {
    motion(false);
    render(<Approach />);
    const run = screen.getByTestId("approach-run");
    expect(run).toHaveAttribute("data-pinned", "true");
    expect(run.style.height).toMatch(/vh$/);
    expect(run.firstElementChild!.className).toContain("sticky");
    expect(section()).toHaveAttribute("data-pull", "on");
    // the first step starts in the middle
    expect(steps().map((s) => s.dataset.active)).toEqual(["true", "false", "false", "false", "false"]);
  });

  test("reduced motion: not pinned, no tall run; the steps simply stack, all sharp", () => {
    motion(true);
    render(<Approach />);
    const run = screen.getByTestId("approach-run");
    expect(run).toHaveAttribute("data-pinned", "false");
    expect(run.style.height).toBe("");
    expect(section()).not.toHaveAttribute("data-pull");
    expect(steps().every((s) => s.dataset.active === undefined)).toBe(true);
  });

  test("each step's number is big, pink and decorative, in a clipped station ready to roll in", () => {
    render(<Approach />);
    steps().forEach((li, i) => {
      const n = li.querySelector(".approach-card [data-station]")!;
      expect(n).toHaveAttribute("aria-hidden", "true");
      expect(n.className).toContain("text-brand");
      expect(n.className).toContain("overflow-hidden");
      expect(n.querySelector(".approach-roll")).toHaveTextContent(String(i + 1).padStart(2, "0"));
      expect(n.nextElementSibling?.tagName).toBe("H3");
    });
  });

  test("the proof chips know their order, so they come into focus one after another", () => {
    render(<Approach />);
    const chips = [...steps()[1]!.querySelectorAll<HTMLElement>(".approach-chip")];
    expect(chips.map((c) => c.style.getPropertyValue("--i"))).toEqual(["0", "1", "2"]);
  });

  test("a decorative gauge: 'Step 01 / 05' over a line with the focus square riding it, a tick per step", () => {
    motion(false);
    render(<Approach />);
    const gauge = screen.getByTestId("approach-gauge");
    expect(gauge).toHaveAttribute("aria-hidden", "true");
    expect(gauge).not.toHaveClass("hidden");
    expect(gauge.querySelector("p")!.textContent!.replace(/\s+/g, " ").trim()).toBe("Step 01 / 05");
    const line = screen.getByTestId("approach-line");
    expect(line.querySelector(".approach-line-fill")).not.toBeNull();
    expect(line.querySelector(".approach-line-square")!.className).toContain("border-brand");
    const ticks = [...line.querySelectorAll<HTMLElement>(".approach-tick")];
    expect(ticks.map((t) => t.style.left)).toEqual(["0%", "25%", "50%", "75%", "100%"]);
    expect(ticks.map((t) => t.dataset.reached)).toEqual(["true", "false", "false", "false", "false"]);
  });

  test("reduced motion: no gauge (nothing to follow in the plain stack)", () => {
    motion(true);
    render(<Approach />);
    expect(screen.getByTestId("approach-gauge")).toHaveClass("hidden");
  });
});
