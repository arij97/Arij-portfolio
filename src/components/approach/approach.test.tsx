import { act, render, screen, within } from "@testing-library/react";
import { STEPS, TILE_SLOTS } from "./approach-data";
import { Approach } from "./approach";

/** Reduced motion on or off; `wide` is the 768px query (the sideways scene) */
const media = (reduced: boolean, wide = true) =>
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("reduce") ? reduced : q.includes("min-width") ? wide : false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

class IO {
  static all: IO[] = [];
  targets: Element[] = [];
  constructor(public cb: IntersectionObserverCallback) {
    IO.all.push(this);
  }
  observe(el: Element) {
    this.targets.push(el);
  }
  unobserve() {}
  disconnect() {}
  enter(el: Element, passed = false) {
    const entry = { target: el, isIntersecting: !passed, boundingClientRect: { top: passed ? -500 : 100 } };
    act(() => this.cb([entry as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver));
  }
}
beforeEach(() => {
  IO.all = [];
  vi.stubGlobal("IntersectionObserver", IO);
});
afterEach(() => vi.unstubAllGlobals());

const section = () => screen.getByRole("region", { name: "Approach" });
/** The five steps (direct children of the list) */
const steps = () =>
  [...screen.getByRole("list", { name: "How I work" }).children].filter((el) => el.tagName === "LI") as HTMLElement[];

test("the #approach anchor the nav links to, its title styled like Skills and the Daily toolkit", () => {
  media(false);
  render(<Approach />);
  expect(section()).toHaveAttribute("id", "approach");
  const h = screen.getByRole("heading", { level: 2, name: "Approach" });
  expect(h).toHaveClass("font-display", "text-5xl", "font-extrabold", "uppercase", "sm:text-7xl");
});

test("five steps, in order, each with a real heading: number and name", () => {
  media(true);
  render(<Approach />);
  expect(screen.getByRole("list", { name: "How I work" }).tagName).toBe("OL");
  expect(steps().map((li) => within(li).getByRole("heading", { level: 3 }).textContent?.replace(/[()]/g, "").trim())).toEqual([
    "01 · Understand the problem",
    "02 · Explore possibilities",
    "03 · Design the experience",
    "04 · Prototype and experiment",
    "05 · Build and refine",
  ]);
});

test("each step: a statement with its key word in pink, a fuller paragraph, and its tiles as a list", () => {
  media(true);
  render(<Approach />);
  steps().forEach((li, i) => {
    const s = STEPS[i]!;
    expect(within(li).getByText(s.statement[1])).toHaveClass("text-[#ff0045]");
    expect(within(li).getByText(s.line)).toBeInTheDocument();
    const tiles = within(li).getByRole("list", { name: new RegExp(`^${s.title}: methods, tools`) });
    expect(within(tiles).getAllByRole("listitem").map((t) => t.textContent)).toEqual([...s.proof]);
  });
});

test("the copy stays true to the CV: no design system claimed, AI named in the prototyping step", () => {
  const all = JSON.stringify(STEPS);
  expect(all).not.toMatch(/design system/i);
  expect(STEPS[3]!.proof).toEqual(expect.arrayContaining(["Claude", "Cursor", "AI prototyping"]));
  // every step's tiles fit the grid's free cells
  for (const s of STEPS) expect(s.proof.length).toBeLessThanOrEqual(TILE_SLOTS.length);
});

describe("the sideways scene (wide screens, motion allowed)", () => {
  test("a tall scene whose stage holds on screen while the track moves sideways", () => {
    media(false, true);
    render(<Approach />);
    expect(section()).toHaveAttribute("data-mode", "track");
    const scene = screen.getByTestId("approach-scene");
    expect(scene.style.height).toMatch(/svh$/);
    expect(scene.querySelector(".approach-stage")).toHaveClass("sticky", "h-svh", "overflow-hidden");
  });

  test("each step is two panels: the statement, then the tile grid with the step's word (decorative)", () => {
    media(false, true);
    render(<Approach />);
    steps().forEach((li, i) => {
      expect(li.querySelectorAll("[data-panel]")).toHaveLength(2);
      const word = li.querySelector(".approach-word")!;
      expect(word).toHaveTextContent(STEPS[i]!.word);
      expect(word).toHaveAttribute("aria-hidden", "true");
    });
  });

  test("the turning tile and the progress line are decorative; nothing to press, nothing plays on its own", () => {
    media(false, true);
    render(<Approach />);
    expect(section().querySelector(".approach-tumbler")).toHaveAttribute("aria-hidden", "true");
    expect(section().querySelector(".approach-progress")!.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(within(section()).queryByRole("button")).toBeNull();
    expect(section().innerHTML).not.toMatch(/4b0489|rounded-full/);
  });

});

test("phones: no sideways scroll; the steps stack, statement then tiles", () => {
  media(false, false);
  render(<Approach />);
  expect(section()).toHaveAttribute("data-mode", "stack");
  expect(screen.getByTestId("approach-scene").style.height).toBe("");
  expect(section().querySelector(".approach-stage")).toBeNull();
});

test("reduced motion: the steps simply stack", () => {
  media(true);
  render(<Approach />);
  expect(section()).toHaveAttribute("data-mode", "stack");
});
