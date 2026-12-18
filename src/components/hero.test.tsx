import { fireEvent, render, screen, within } from "@testing-library/react";
import { DECK, fanPose } from "./hero-deck";
import { Hero } from "./hero";

test("headline is the hero heading, read as one phrase", () => {
  render(<Hero />);
  expect(screen.getByRole("heading", { level: 2, name: "From blur to focus." })).toBeInTheDocument();
});

test("intro uses Arij's own copy", () => {
  render(<Hero />);
  expect(screen.getByText("I turn blurred ideas into clear, working experiences.")).toBeInTheDocument();
  expect(
    screen.getByText(
      "I’m a Design Engineer bridging design, code, and AI to turn complexity into clarity. From the first pixel to the final build, I make things happen.",
    ),
  ).toBeInTheDocument();
});

test("no facts pills under the copy", () => {
  render(<Hero />);
  expect(screen.queryByRole("list", { name: "At a glance" })).toBeNull();
});

test("no dots network and no movable focus square: the hero is plain behind the words", () => {
  render(<Hero />);
  expect(screen.queryByTestId("neural-layer")).toBeNull();
  expect(screen.queryByRole("button", { name: /Focus square/ })).toBeNull();
  expect(screen.queryByText("Move the square to blur or focus")).toBeNull();
});

describe("the agents who build the hero", () => {
  test("decorative: the cursors are hidden from screen readers, who hear the hero's own words", () => {
    render(<Hero />);
    expect(screen.getByTestId("hero-agents")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });

  test("they build only what the hero already shows: both headline lines, the copy and the cards", () => {
    render(<Hero />);
    const parts = [...document.querySelectorAll("[data-build-part]")].map((el) => el.getAttribute("data-build-part"));
    expect(parts).toEqual(["line-1", "line-2", "copy", "deck"]);
  });

  test("without the browser's animations (or with reduced motion) the hero is simply there", () => {
    render(<Hero />);
    // jsdom has no Element.animate: nothing waits, nothing is hidden
    expect(document.querySelector("[data-hero-build]")).toHaveAttribute("data-hero-build", "done");
  });
});

test("Pause motion stops the turning tiles (WCAG 2.2.2), and says when it's paused", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  render(<Hero />);
  fireEvent.click(screen.getByRole("button", { name: "Pause motion" }));
  expect(document.documentElement).toHaveAttribute("data-motion-paused");
  expect(screen.getByRole("button", { name: "Play motion" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "Play motion" }));
  expect(document.documentElement).not.toHaveAttribute("data-motion-paused");
  vi.unstubAllGlobals();
});

describe("accent shadow drop, on the right", () => {
  test("replaces the pixel field: a soft #f0251d drop, decorative only", () => {
    render(<Hero />);
    expect(screen.queryByTestId("pixel-field")).toBeNull();
    const drop = screen.getByTestId("hero-drop");
    expect(drop).toHaveAttribute("aria-hidden", "true");
    expect(drop).toHaveClass("hero-drop", "pointer-events-none");
  });

  test("the headline stays simple: no shadow copy of the text", () => {
    render(<Hero />);
    expect(screen.queryByTestId("hero-shadow")).toBeNull();
    expect(screen.getByTestId("hero-drop").textContent).toBe("");
  });
});

test("everything centred, the headline huge with a turning tile in each line (no focus square face)", () => {
  render(<Hero />);
  const h2 = screen.getByRole("heading", { level: 2, name: "From blur to focus." });
  expect(h2.className).toContain("text-[clamp(3.6rem,12vw,11.5rem)]");
  const tiles = h2.querySelectorAll(".morph-tile");
  expect(tiles.length).toBeGreaterThanOrEqual(2);
  for (const t of tiles) {
    expect(t.closest('[aria-hidden="true"]')).not.toBeNull(); // decorative
    expect(t.querySelectorAll(".morph-face")).toHaveLength(3); // pink square, four squares, logo
  }
  expect(screen.queryByRole("group", { name: "Keychain" })).toBeNull();
  expect(screen.getByRole("region", { name: "Hero" })).toHaveClass("items-center", "text-center");
  expect(screen.queryByRole("link", { name: /See my work/ })).toBeNull(); // the Work card took its place
  expect(screen.queryByRole("tablist")).toBeNull();
});

test("the page's h1 (Arij's name) lives in the hero, so it's there after the intro is gone", () => {
  render(<Hero />);
  const h1 = screen.getByRole("heading", { level: 1, name: "Arij Ben Hammadi" });
  expect(h1).toHaveClass("sr-only");
});

describe("the deck of cards (after muhammadsaadiqbal.com)", () => {
  test("five cards in page order, each a real link to its section, in a named nav", () => {
    render(<Hero />);
    const nav = screen.getByRole("navigation", { name: "Explore the page" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["#work", "#recommendations", "#approach", "#about", "#contact"]);
    // the name is the title alone: the number and the squares are decorative
    expect(links.map((a) => a.textContent?.replace(/\d+$/, ""))).toEqual(DECK.map((c) => c.title));
    for (const a of links) {
      expect(a).toHaveAccessibleName(DECK[links.indexOf(a)]!.title);
      expect(a.className).toContain("focus-visible:outline");
    }
  });

  test("fanned: tilted out from the middle, the outer cards lower; the middle one straight", () => {
    const poses = DECK.map((_, k) => fanPose(k, DECK.length));
    expect(poses[2]).toEqual({ off: 0, rotate: 0, drop: 0 });
    expect(poses[0]!.rotate).toBeLessThan(0);
    expect(poses[4]!.rotate).toBeGreaterThan(0);
    expect(poses[0]!.drop).toBeGreaterThan(poses[1]!.drop);
    expect(poses[0]!.drop).toBe(poses[4]!.drop);
  });
});

test("no CV bar in the hero: the CV lives in the menu", () => {
  render(<Hero />);
  expect(screen.queryByRole("link", { name: /Download CV/ })).toBeNull();
  expect(screen.queryByRole("button", { name: "Copy email address" })).toBeNull();
});
