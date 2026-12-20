import { VIOLET } from "@/lib/brand";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { RECOMMENDATIONS } from "./recommendations-data";
import { REC_HINT, Recommendations } from "./recommendations";
import { COUNT, LOOP, PERIOD, cardTime, middleCard, offset, settledAt, slot } from "./warp/timeline";
import { place } from "./warp/geometry";
import { TONES } from "./warp/faces";

afterEach(() => vi.unstubAllGlobals());

/** Reduced motion on or off; `wide` is the 768px query (the floating cards) */
function media(reduced: boolean, wide = true) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("reduce") ? reduced : q.includes("min-width") ? wide : false,
    addEventListener() {},
    removeEventListener() {},
  }));
}

const section = () => screen.getByRole("region", { name: "What people say about me" });
const cardFor = (name: string) => screen.getByRole("button", { name: `Read ${name}'s recommendation` });

describe("content", () => {
  test("six recommendations, Feriel's and Badreddine's added last", () => {
    expect(RECOMMENDATIONS.map((r) => r.name)).toEqual([
      "Melissa Leffler",
      "Marcelo Paiva",
      "Ksontini Mohamed Elyes",
      "Yessmine Trabelsi",
      "Feriel Ben Chedly",
      "Badreddine Aniba",
    ]);
  });

  test("each pull quote is lifted word for word from its recommendation", () => {
    for (const r of RECOMMENDATIONS) expect(r.text.join(" ")).toContain(r.pull);
  });

  test("the hint counts the people and says what to do", () => {
    expect(REC_HINT).toMatch(/^6 people/);
    expect(REC_HINT).toMatch(/Pick a card/);
  });

});

describe("the section", () => {
  test("on the page's own background (no pink); the #recommendations anchor", () => {
    media(false);
    render(<Recommendations />);
    expect(section()).toHaveAttribute("id", "recommendations");
    expect(section()).toHaveClass("bg-white", "tone-light");
    expect(section().className).not.toContain("brand");
  });

  test("the title is styled like every section title, read once, its letters filling in as you scroll", () => {
    media(false);
    render(<Recommendations />);
    const h = screen.getByRole("heading", { level: 2 });
    expect(h).toHaveAccessibleName("What people say about me");
    expect(h).toHaveClass("font-display", "text-5xl", "uppercase", "sm:text-7xl");
    const letters = h.querySelectorAll(".rec-fill");
    expect(letters).toHaveLength("Whatpeoplesayaboutme".length);
    expect(letters[0]!.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  test("reduced motion: every letter is simply filled", () => {
    media(true);
    render(<Recommendations />);
    const letters = [...screen.getByRole("heading", { level: 2 }).querySelectorAll(".rec-fill")];
    expect(letters.every((l) => l.hasAttribute("data-lit"))).toBe(true);
  });
});

describe("the bent track (after the Warp Cards prompt)", () => {
  test("a picture: the stage is hidden from screen readers", () => {
    media(false);
    render(<Recommendations />);
    expect(screen.getByTestId("warp-stage")).toHaveAttribute("aria-hidden", "true");
  });

  test("its own pause (WCAG 2.2.2), and none under reduced motion", () => {
    media(false);
    const { unmount } = render(<Recommendations />);
    const pause = screen.getByRole("button", { name: "Pause the cards" });
    fireEvent.click(pause);
    expect(screen.getByRole("button", { name: "Play the cards" })).toHaveAttribute("aria-pressed", "true");
    unmount();
    media(true);
    render(<Recommendations />);
    expect(screen.queryByRole("button", { name: /the cards/ })).toBeNull();
  });

  test("one card per recommendation; each holds the middle, then the track moves on", () => {
    expect(COUNT).toBe(RECOMMENDATIONS.length);
    expect(offset(0)).toBe(0);
    expect(offset(PERIOD * 2 + 0.5)).toBe(2);
    expect(offset(LOOP)).toBe(0); // seamless
    expect(middleCard(settledAt(3))).toBe(3);
    expect(slot(1, 0)).toBe(1);
    expect(slot(COUNT - 1, 0)).toBe(-1);
    expect(cardTime(settledAt(2), 2)).toBeCloseTo(2, 5);
  });

  test("the middle card sits flat; the neighbours smaller, at ±474", () => {
    expect(place(0)).toEqual({ x: 0, s: 1 });
    expect(place(1).x).toBe(474);
    expect(place(-1).s).toBeCloseTo(0.84);
  });

  test("card colours: black, pink, greys; no violet", () => {
    expect(TONES.map((t) => t.bg)).not.toContain(VIOLET);
    expect(TONES.length).toBeGreaterThanOrEqual(RECOMMENDATIONS.length);
  });
});

describe("the name buttons", () => {
  test("one real button per person, in a named list, in order", () => {
    media(false);
    render(<Recommendations />);
    const list = within(section()).getByRole("list", { name: "Recommendations" });
    expect(within(list).getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(
      RECOMMENDATIONS.map((r) => `Read ${r.name}'s recommendation`),
    );
    for (const r of RECOMMENDATIONS) expect(cardFor(r.name).className).toContain("focus-visible:outline");
  });
});

describe("picking a card up", () => {
  test("a click opens it sharp in the middle: the full text as real paragraphs, focus moved in", () => {
    media(false);
    render(<Recommendations />);
    const r = RECOMMENDATIONS[1]!;
    fireEvent.click(cardFor(r.name));
    const reader = screen.getByRole("region", { name: `Recommendation from ${r.name}` });
    expect(reader).toHaveFocus();
    for (const para of r.text) expect(within(reader).getByText(para).tagName).toBe("P");
    expect(within(reader).getByText(r.name)).toBeInTheDocument();
    expect(cardFor(r.name)).toHaveAttribute("aria-expanded", "true");
    expect(section()).toHaveAttribute("data-open", "true");
  });

  test("← and → (buttons or arrow keys) move between them, with the count", () => {
    media(false);
    render(<Recommendations />);
    fireEvent.click(cardFor(RECOMMENDATIONS[0]!.name));
    expect(screen.getByText("01 / 06")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next recommendation" }));
    expect(screen.getByRole("region", { name: `Recommendation from ${RECOMMENDATIONS[1]!.name}` })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByTestId("rec-reader"), { key: "ArrowLeft" });
    fireEvent.keyDown(screen.getByTestId("rec-reader"), { key: "ArrowLeft" });
    expect(screen.getByText("06 / 06")).toBeInTheDocument();
  });

  test("Back to all (or Esc) puts it down and returns focus to its card", () => {
    media(false);
    render(<Recommendations />);
    const r = RECOMMENDATIONS[2]!;
    fireEvent.click(cardFor(r.name));
    fireEvent.click(screen.getByRole("button", { name: "Back to all" }));
    expect(screen.queryByTestId("rec-reader")).toBeNull();
    expect(cardFor(r.name)).toHaveFocus();
    fireEvent.click(cardFor(r.name));
    fireEvent.keyDown(screen.getByTestId("rec-reader"), { key: "Escape" });
    expect(screen.queryByTestId("rec-reader")).toBeNull();
    expect(section()).toHaveAttribute("data-open", "false");
  });
});

test("the names sit on top of the cards, the one in the middle marked as current", () => {
  media(false);
  render(<Recommendations />);
  const list = within(section()).getByRole("list", { name: "Recommendations" });
  const stage = screen.getByTestId("warp-stage");
  // the names come before the track
  expect(list.compareDocumentPosition(stage) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(cardFor(RECOMMENDATIONS[0]!.name)).toHaveAttribute("aria-current", "true");
});
