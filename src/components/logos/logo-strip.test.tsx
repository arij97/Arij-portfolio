import { fireEvent, render, screen, within } from "@testing-library/react";
import { COMPANIES, LogoStrip } from "./logo-strip";

test("the companies Arij has worked with, as confirmed", () => {
  expect(COMPANIES).toEqual(["ClearCompany", "EY", "Avidida", "AI-RE", "Cimpress", "Winderon"]);
});

test("screen readers get one plain list of names, not the moving copies", () => {
  render(<LogoStrip />);
  const region = screen.getByRole("region", { name: "Worked with" });
  const list = within(region).getByRole("list");
  expect(within(list).getAllByRole("listitem").map((li) => li.textContent)).toEqual([...COMPANIES]);
  for (const el of screen.getAllByTestId("logo-track")) expect(el.closest("[aria-hidden='true']")).not.toBeNull();
});

test("blur to focus: a soft track, a sharp track shown only inside the glass lens", () => {
  render(<LogoStrip />);
  const [soft, sharp] = screen.getAllByTestId("logo-track");
  expect(soft).toHaveAttribute("data-focus", "soft");
  expect(sharp).toHaveAttribute("data-focus", "sharp");
  expect(screen.getByTestId("logo-lens")).toBeInTheDocument();
});

test("each track holds the names twice, for a seamless loop", () => {
  render(<LogoStrip />);
  const [soft] = screen.getAllByTestId("logo-track");
  expect(soft.children).toHaveLength(COMPANIES.length * 2);
});

test("the moving row can be paused and played again (WCAG 2.2.2)", () => {
  render(<LogoStrip />);
  const button = screen.getByRole("button", { name: "Pause the moving logos" });
  expect(button).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("region", { name: "Worked with" })).toHaveAttribute("data-paused", "true");
  expect(button.className).toContain("min-h-11");
});
