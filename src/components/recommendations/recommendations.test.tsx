import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RECOMMENDATIONS } from "./recommendations-data";
import { Recommendations } from "./recommendations";

afterEach(() => vi.unstubAllGlobals());

/** Motion allowed: the deck. Reduced motion: the list. */
function motion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("reduce") ? reduced : false,
    addEventListener() {},
    removeEventListener() {},
  }));
}

/** Cards waiting behind the top of the deck are aria-hidden and inert, so find them by label */
const card = (name: string) => {
  const el = document.querySelector<HTMLElement>(`article[aria-label="Recommendation from ${name}"]`);
  if (!el) throw new Error(`no card for ${name}`);
  return el;
};

describe("content", () => {
  test("four recommendations, Yessmine's added last", () => {
    expect(RECOMMENDATIONS.map((r) => r.name)).toEqual([
      "Melissa Leffler",
      "Marcelo Paiva",
      "Ksontini Mohamed Elyes",
      "Yessmine Trabelsi",
    ]);
  });

  test("each pull quote is lifted word for word from its recommendation", () => {
    for (const r of RECOMMENDATIONS) expect(r.text.join(" ")).toContain(r.pull);
  });

  test("a labelled section with one card per recommender, in order", () => {
    render(<Recommendations />);
    const section = screen.getByRole("region", { name: "Recommendations" });
    expect(section).toHaveAttribute("id", "recommendations");
    expect(within(section).getAllByRole("article", { hidden: true }).map((a) => a.getAttribute("aria-label"))).toEqual(
      RECOMMENDATIONS.map((r) => `Recommendation from ${r.name}`),
    );
  });

  test("little text on each card: the pull quote, name, role and relationship", () => {
    render(<Recommendations />);
    for (const r of RECOMMENDATIONS) {
      const c = card(r.name);
      expect(c.querySelector("blockquote")).toHaveTextContent(r.pull);
      expect(within(c).getByText(r.name)).toBeInTheDocument();
      expect(within(c).getByText(r.role)).toBeInTheDocument();
      expect(within(c).getByText(r.relationship)).toBeInTheDocument();
    }
  });

  test("no LinkedIn photos: initials are decorative", () => {
    render(<Recommendations />);
    expect(screen.queryAllByRole("img")).toHaveLength(0);
    for (const r of RECOMMENDATIONS) expect(within(card(r.name)).getByText(r.initials)).toHaveAttribute("aria-hidden", "true");
  });

  test("no red glow behind the text any more (contrast)", () => {
    render(<Recommendations />);
    expect(screen.queryByTestId("rec-glow")).toBeNull();
  });

  test("the full text opens and closes with a real button, hidden while closed", async () => {
    motion(true); // list: every card reachable
    const user = userEvent.setup();
    render(<Recommendations />);
    const r = RECOMMENDATIONS[1];
    const button = within(card(r.name)).getByRole("button", { name: `Read full recommendation from ${r.name}` });
    expect(button).toHaveAttribute("aria-expanded", "false");
    const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
    expect(panel).toHaveAttribute("inert");
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panel).not.toHaveAttribute("inert");
    expect(within(panel).getByText(r.text[3])).toBeInTheDocument();
  });

  test("the heading has the hero's focus square, writes in letter by letter, read once", () => {
    render(<Recommendations />);
    const heading = screen.getByRole("heading", { level: 2, name: "Recommendations" });
    expect(heading.querySelectorAll(".rec-letter")).toHaveLength("Recommendations".length);
    expect(screen.getByTestId("rec-square")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("the deck: one card at a time", () => {
  test("shows the first recommendation on top; the others wait behind, hidden from screen readers", () => {
    motion(false);
    render(<Recommendations />);
    expect(screen.getByTestId("rec-deck")).toHaveAttribute("data-mode", "deck");
    expect(screen.getByTestId("rec-counter")).toHaveTextContent("01 / 04");
    expect(card(RECOMMENDATIONS[0].name)).not.toHaveAttribute("aria-hidden");
    for (const r of RECOMMENDATIONS.slice(1)) {
      expect(card(r.name)).toHaveAttribute("aria-hidden", "true");
      expect(card(r.name)).toHaveAttribute("inert");
    }
  });

  test("Next and Previous move through them, wrapping round, and announce the change", async () => {
    motion(false);
    const user = userEvent.setup();
    render(<Recommendations />);
    await user.click(screen.getByRole("button", { name: "Next recommendation" }));
    expect(screen.getByTestId("rec-counter")).toHaveTextContent("02 / 04");
    expect(card(RECOMMENDATIONS[1].name)).not.toHaveAttribute("aria-hidden");
    expect(screen.getByTestId("rec-live")).toHaveTextContent(`2 of 4: ${RECOMMENDATIONS[1].name}`);
    await user.click(screen.getByRole("button", { name: "Previous recommendation" }));
    await user.click(screen.getByRole("button", { name: "Previous recommendation" }));
    expect(screen.getByTestId("rec-counter")).toHaveTextContent("04 / 04");
  });

  test("arrow keys move through the deck when focus is inside it", () => {
    motion(false);
    render(<Recommendations />);
    const deck = screen.getByTestId("rec-deck");
    fireEvent.keyDown(deck, { key: "ArrowRight" });
    expect(screen.getByTestId("rec-counter")).toHaveTextContent("02 / 04");
    fireEvent.keyDown(deck, { key: "ArrowLeft" });
    expect(screen.getByTestId("rec-counter")).toHaveTextContent("01 / 04");
  });

  test("a sideways swipe on the top card flips to the next one", () => {
    motion(false);
    render(<Recommendations />);
    const top = card(RECOMMENDATIONS[0].name);
    act(() => {
      fireEvent.pointerDown(top, { clientX: 300, pointerType: "touch" });
      fireEvent.pointerUp(top, { clientX: 150, pointerType: "touch" });
    });
    expect(screen.getByTestId("rec-counter")).toHaveTextContent("02 / 04");
  });

  test("fanned in perspective: the one before on the left, the one after on the right, the rest behind", () => {
    motion(false);
    render(<Recommendations />);
    const pos = () => RECOMMENDATIONS.map((r) => card(r.name).dataset.pos);
    expect(pos()).toEqual(["0", "1", "2", "-1"]);
    fireEvent.keyDown(screen.getByTestId("rec-deck"), { key: "ArrowRight" });
    expect(pos()).toEqual(["-1", "0", "1", "2"]);
  });

  test("clicking a side card brings it to the middle", async () => {
    motion(false);
    const user = userEvent.setup();
    render(<Recommendations />);
    // The side card itself is inert; its holder takes the click (mouse/touch only, keyboard uses the buttons)
    await user.click(screen.getByTestId(`rec-pick-${RECOMMENDATIONS[3].name}`));
    expect(screen.getByTestId("rec-counter")).toHaveTextContent("04 / 04");
    expect(card(RECOMMENDATIONS[3].name)).toHaveAttribute("data-pos", "0");
  });

  test("the card in the middle stands out: an accent edge, a bigger mark and initials", () => {
    motion(false);
    render(<Recommendations />);
    const top = card(RECOMMENDATIONS[0].name);
    expect(top.querySelector(".rec-edge")).toHaveAttribute("aria-hidden", "true");
    expect(within(top).getByText(RECOMMENDATIONS[0].initials).className).toContain("size-12");
  });

  test("controls are 44px targets", () => {
    motion(false);
    render(<Recommendations />);
    for (const name of ["Next recommendation", "Previous recommendation"]) {
      expect(screen.getByRole("button", { name }).className).toContain("size-11");
    }
  });
});

test("reduced motion (or no JS yet): a plain list, every card readable, no deck controls", () => {
  motion(true);
  render(<Recommendations />);
  expect(screen.getByTestId("rec-deck")).toHaveAttribute("data-mode", "list");
  for (const r of RECOMMENDATIONS) expect(card(r.name)).not.toHaveAttribute("aria-hidden");
  expect(screen.queryByRole("button", { name: "Next recommendation" })).toBeNull();
});
