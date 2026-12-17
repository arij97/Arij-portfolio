import { fireEvent, render, screen, within } from "@testing-library/react";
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

describe("the wheel of cards", () => {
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

  test("tabs name the five steps; the current one is pressed; choosing one turns the wheel to it", () => {
    render(<Approach />);
    const nav = screen.getByRole("navigation", { name: "Steps" });
    const tabs = within(nav).getAllByRole("button");
    expect(tabs.map((t) => t.textContent)).toEqual(["Understand", "Explore", "Design", "Prototype", "Build"]);
    expect(tabs.map((t) => t.getAttribute("aria-pressed"))).toEqual(["true", "false", "false", "false", "false"]);
    fireEvent.click(tabs[3]!);
    expect(tabs[3]).toHaveAttribute("aria-pressed", "true");
  });

  test("tabs carry the full step in their name, and the arrow keys move between them", () => {
    render(<Approach />);
    const tabs = within(screen.getByRole("navigation", { name: "Steps" })).getAllByRole("button");
    expect(tabs[0]).toHaveAccessibleName("Understand: Understand the problem");
    fireEvent.keyDown(tabs[0]!, { key: "ArrowRight" });
    expect(tabs[1]).toHaveFocus();
    expect(tabs[1]).toHaveAttribute("aria-pressed", "true");
    fireEvent.keyDown(tabs[1]!, { key: "End" });
    expect(tabs[4]).toHaveAttribute("aria-pressed", "true");
  });

  test("with motion, a chain of five neurons above the wheel: walked steps lit, the current one firing", () => {
    motion(false);
    render(<Approach />);
    const chain = document.querySelector(".approach-chain")!;
    expect(chain).toHaveAttribute("aria-hidden", "true");
    const cells = () => [...chain.querySelectorAll<SVGElement>(".approach-chain-cell")].map((c) => c.dataset.state);
    expect(cells()).toEqual(["current", "ahead", "ahead", "ahead", "ahead"]);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Steps" })).getAllByRole("button")[2]!);
    expect(cells()).toEqual(["passed", "passed", "current", "ahead", "ahead"]);
  });

  test("reduced motion: no chain (nothing turns)", () => {
    motion(true);
    render(<Approach />);
    expect(document.querySelector(".approach-chain")).toBeNull();
  });

  test("on a white background, with no blur or pink outline on any card", () => {
    motion(false);
    render(<Approach />);
    expect(section().className).toContain("bg-white");
    for (const s of steps()) expect(s.style.filter).toBe("");
  });

  test("the middle card is black, the next one violet: both keep their colours in both themes", () => {
    motion(false);
    render(<Approach />);
    const card = (i: number) => steps()[i]!.querySelector(".approach-card")!;
    expect(card(0).className).toContain("bg-black");
    expect(card(1).className).toContain("bg-[#4b0489]");
    expect(card(0).className).toContain("tone-fixed");
    expect(card(2).className).toContain("bg-neutral-100"); // a clear, light grey
    expect(card(0).className).toContain("rounded-none"); // sharp corners
  });
});
