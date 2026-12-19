import { fireEvent, render, screen } from "@testing-library/react";
import { Hero } from "./hero";

test("Arij's name is the page's h1 (for screen readers), and the headline is the one visible heading, read as one phrase", () => {
  render(<Hero />);
  expect(screen.getByRole("heading", { level: 1, name: "Arij Ben Hammadi" })).toHaveClass("sr-only");
  expect(screen.getByRole("heading", { level: 2, name: "From blur to focus." })).toBeInTheDocument();
});

test("the old copy is back: Arij's own two lines", () => {
  render(<Hero />);
  expect(screen.getByText("I turn blurred ideas into clear, working experiences.")).toBeInTheDocument();
  expect(
    screen.getByText(
      "I’m a Design Engineer bridging design, code, and AI to turn complexity into clarity. From the first pixel to the final build, I make things happen.",
    ),
  ).toBeInTheDocument();
});

test("after dakshgajjar.com: white with black type, in fixed colours, a huge heavy tight headline, two lines that each come into focus in turn", () => {
  render(<Hero />);
  const hero = screen.getByRole("region", { name: "Hero" });
  expect(hero).toHaveClass("tone-fixed", "bg-white", "text-[#0a0a0a]");
  const h2 = screen.getByRole("heading", { level: 2 });
  expect(h2.className).toContain("text-[clamp(3.4rem,14.7vw,17rem)]");
  expect(h2.className).toContain("tracking-[-0.085em]");
  expect(h2.className).toContain("leading-[0.78]");
  const lines = [...h2.querySelectorAll(".hero-line")] as HTMLElement[];
  expect(lines.map((l) => l.textContent)).toEqual(["From blur", "to focus."]);
  expect(lines.map((l) => l.style.getPropertyValue("--i"))).toEqual(["0", "1"]);
  // the first line rests a little soft, the second sharp: from blur to focus
  expect(lines[0]!.style.getPropertyValue("--rest-blur")).toBe("3px");
  expect(lines[1]!.style.getPropertyValue("--rest-blur")).toBe("");
});

test("nothing from the other heroes is left: no room, no 3D logo, no agents, no tiles, no cards", () => {
  render(<Hero />);
  expect(screen.queryByTestId("hero-room")).toBeNull();
  expect(screen.queryByTestId("hero-agents")).toBeNull();
  expect(screen.queryByTestId("card-agent")).toBeNull();
  expect(document.querySelector(".morph-tile")).toBeNull();
  expect(document.querySelector("[data-deck-card]")).toBeNull();
});

test("the other side: the grid pattern: backgrounds in shades of clear grey, no words or shapes, one cell marked for the square to jump into, decorative, from a desktop width up, behind the square and the words", () => {
  render(<Hero />);
  const pattern = screen.getByTestId("hero-pattern");
  expect(pattern).toHaveAttribute("aria-hidden", "true");
  expect(pattern.className).toContain("pointer-events-none");
  expect(pattern.className).toContain("hidden");
  expect(pattern.className).toContain("lg:grid");
  expect(pattern.className).toContain("mask-image"); // it dissolves toward the text
  expect(pattern.textContent).toBe(""); // no words in it at all
  // only backgrounds: no words, no shapes (the square isn't there until the writing square jumps in), but one cell is marked for it
  expect(pattern.querySelectorAll("span, svg")).toHaveLength(0);
  expect(pattern.querySelectorAll("[data-square-cell]")).toHaveLength(1);
  // one composition, not a strip: 24 cells in several shades of grey, and none of them coloured
  expect(pattern.children).toHaveLength(24);
  const shades = new Set([...pattern.children].map((c) => (c as HTMLElement).dataset.shade));
  expect(shades.size).toBeGreaterThanOrEqual(3);
  for (const c of pattern.children) {
    const hex = ((c as HTMLElement).style.backgroundColor || "").replace(/\s/g, "");
    const m = hex.match(/rgb\((\d+),(\d+),(\d+)\)/);
    expect(m).not.toBeNull();
    expect(m![1]).toBe(m![2]); // r = g = b: grey, never pink
    expect(m![2]).toBe(m![3]);
  }
  // before the square in the page, so the square draws over it
  expect(pattern.compareDocumentPosition(screen.getByTestId("hero-hopper")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test("the writing square: a decorative three.js layer over the headline, which it writes letter by letter and then rests", () => {
  render(<Hero />);
  const hopper = screen.getByTestId("hero-hopper");
  expect(hopper).toHaveAttribute("aria-hidden", "true");
  expect(hopper.className).toContain("pointer-events-none");
  expect(hopper.className).toContain("z-20"); // over the headline (which is z-10)
  // every letter is its own decorative span, 16 of them, for the square to land on; the heading still reads as one phrase
  const letters = document.querySelectorAll(".hero-letter");
  expect(letters).toHaveLength(16);
  for (const l of letters) expect(l).toHaveAttribute("aria-hidden", "true");
  expect([...letters].map((l) => l.textContent).join("")).toBe("Fromblurtofocus.");
  // it writes once and stops, so there is no Pause motion on the hero (nothing keeps moving)
  expect(screen.queryByRole("button", { name: /Pause motion/ })).toBeNull();
});

test("no thread or finish line any more: the writing square is all there is", () => {
  render(<Hero />);
  expect(screen.queryByTestId("hero-thread")).toBeNull();
  expect(screen.queryByTestId("hero-thread-back")).toBeNull();
  expect(screen.queryByRole("button", { name: /Next project/ })).toBeNull();
});

test("the copy is big enough to read at a glance: 20 to 24 px for the first line, 16 to 20 px for the rest", () => {
  render(<Hero />);
  const first = screen.getByText("I turn blurred ideas into clear, working experiences.");
  expect(first.className).toContain("text-xl");
  expect(first.className).toContain("sm:text-2xl");
  expect(first.className).not.toContain("font-mono");
  // the first line is one line wherever there is room for it
  expect(first.className).toContain("sm:whitespace-nowrap");
});

describe("Scroll to enter", () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  });
  afterEach(() => vi.unstubAllGlobals());

  test("small mono capitals, bottom right, a real button big enough to press", () => {
    render(<Hero />);
    const cue = screen.getByRole("button", { name: "Scroll to enter" });
    expect(cue.className).toContain("min-h-11");
    expect(cue.className).toContain("focus-visible:outline");
    expect(cue.className).toContain("font-mono");
  });

  test("pressing it scrolls to the end of the hero, gliding", () => {
    render(<Hero />);
    fireEvent.click(screen.getByRole("button", { name: "Scroll to enter" }));
    expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }));
  });

  test("with reduced motion it jumps instead of gliding", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    render(<Hero />);
    fireEvent.click(screen.getByRole("button", { name: "Scroll to enter" }));
    expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "auto" }));
  });
});
