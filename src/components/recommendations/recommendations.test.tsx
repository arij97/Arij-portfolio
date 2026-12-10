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
  const button = within(card).getByRole("button", { name: `Read ${r.name}'s full recommendation` });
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
