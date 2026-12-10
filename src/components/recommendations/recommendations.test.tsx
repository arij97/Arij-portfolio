import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RECOMMENDATIONS } from "./recommendations-data";
import { Recommendations } from "./recommendations";

test("a labelled section with one card per recommender, in order", () => {
  render(<Recommendations />);
  const section = screen.getByRole("region", { name: "Recommendations" });
  expect(section).toHaveAttribute("id", "recommendations");
  expect(within(section).getAllByRole("article").map((a) => a.getAttribute("aria-label"))).toEqual(
    RECOMMENDATIONS.map((r) => `Recommendation from ${r.name}`),
  );
});

test("each pull quote is lifted word for word from its recommendation", () => {
  for (const r of RECOMMENDATIONS) expect(r.text.join(" ")).toContain(r.pull);
});

test("each card shows the pull quote, name, role and relationship", () => {
  render(<Recommendations />);
  for (const r of RECOMMENDATIONS) {
    const card = screen.getByRole("article", { name: `Recommendation from ${r.name}` });
    expect(card.querySelector("blockquote")).toHaveTextContent(r.pull);
    expect(within(card).getByText(r.name)).toBeInTheDocument();
    expect(within(card).getByText(r.role)).toBeInTheDocument();
    expect(within(card).getByText(r.relationship)).toBeInTheDocument();
  }
});

test("no LinkedIn photos: initials are decorative", () => {
  render(<Recommendations />);
  expect(screen.queryAllByRole("img")).toHaveLength(0);
  for (const r of RECOMMENDATIONS) expect(screen.getByText(r.initials)).toHaveAttribute("aria-hidden", "true");
});

test("the full text opens and closes with a real button, and is hidden while closed", async () => {
  const user = userEvent.setup();
  render(<Recommendations />);
  const r = RECOMMENDATIONS[1];
  const card = screen.getByRole("article", { name: `Recommendation from ${r.name}` });
  // The spoken name starts with the visible words (WCAG 2.5.3)
  const button = within(card).getByRole("button", { name: `Read full recommendation from ${r.name}` });
  expect(button).toHaveAttribute("aria-expanded", "false");
  const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
  expect(panel).toHaveAttribute("inert");

  await user.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
  expect(panel).not.toHaveAttribute("inert");
  expect(within(panel).getByText(r.text[3])).toBeInTheDocument();

  await user.click(button);
  expect(button).toHaveAttribute("aria-expanded", "false");
});

test("the button has a 44px touch target", () => {
  render(<Recommendations />);
  for (const b of screen.getAllByRole("button", { name: /full recommendation/ })) {
    expect(b.className).toContain("min-h-11");
  }
});

describe("blur to focus while scrolling", () => {
  test("the black section is a sheet that rises over the off-white Work section", () => {
    render(<Recommendations />);
    const section = screen.getByRole("region", { name: "Recommendations" });
    expect(section).toHaveClass("sheet-rise", "bg-black");
    expect(section.parentElement).toHaveClass("bg-neutral-50");
  });

  test("the heading writes in letter by letter, but is read as one word", () => {
    render(<Recommendations />);
    const heading = screen.getByRole("heading", { level: 2, name: "Recommendations" });
    const letters = heading.querySelectorAll(".rec-letter");
    expect(letters).toHaveLength("Recommendations".length);
    expect(letters[0].parentElement).toHaveAttribute("aria-hidden");
  });

  test("the heading starts sharp (no JS = never stuck blurred)", () => {
    render(<Recommendations />);
    // Before the observer runs in a browser, nothing marks it out of focus
    const heading = screen.getByRole("heading", { level: 2, name: "Recommendations" });
    expect(heading.closest('[data-focus="out"]')).toBeNull();
  });

  test("cards come into focus one after another", () => {
    render(<Recommendations />);
    const delays = screen.getAllByRole("article").map((a) => a.style.transitionDelay);
    expect(delays).toEqual(["0ms", "150ms", "300ms"]);
  });

  test("pull quotes sharpen word by word, but screen readers hear one sentence", () => {
    render(<Recommendations />);
    const quote = screen.getAllByRole("article")[0].querySelector("blockquote")!;
    expect(quote.querySelector(".sr-only")).toHaveTextContent(RECOMMENDATIONS[0].pull);
    const words = quote.querySelectorAll(".rec-word");
    expect(words.length).toBe(RECOMMENDATIONS[0].pull.split(" ").length);
    expect(words[0].parentElement).toHaveAttribute("aria-hidden");
  });
});

describe("cards, frosted glass and a focus frame", () => {
  test("each recommendation sits in its own card", () => {
    render(<Recommendations />);
    for (const card of screen.getAllByRole("article")) expect(card).toHaveClass("rec-card");
  });

  test("a soft accent glow drifts behind the frosted cards, decorative only", () => {
    render(<Recommendations />);
    const glow = screen.getByTestId("rec-glow");
    expect(glow).toHaveAttribute("aria-hidden", "true");
    expect(glow).toHaveClass("pointer-events-none");
  });

  test("hovering one card brings it into focus and softens the others (CSS on the grid)", () => {
    render(<Recommendations />);
    expect(screen.getAllByRole("article")[0].parentElement).toHaveClass("rec-grid");
  });

  test("the heading has the hero's focus square, and is still read once", () => {
    render(<Recommendations />);
    expect(screen.getByTestId("rec-square")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("rec-focus")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getAllByRole("heading", { level: 2, name: "Recommendations" })).toHaveLength(1);
  });
});
