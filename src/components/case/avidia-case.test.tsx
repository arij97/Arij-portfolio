import { render, screen, within } from "@testing-library/react";
import { AVIDIA } from "./avidia-data";
import { AvidiaCase } from "./avidia-case";

test("one h1, the project's name, with its tagline", () => {
  render(<AvidiaCase />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Avidia"]);
  expect(screen.getByText(AVIDIA.tagline)).toBeInTheDocument();
});

test("all nine redesigned screens are real images with words for screen readers", () => {
  render(<AvidiaCase />);
  for (const s of AVIDIA.screens) {
    expect(s.src).toMatch(/^\/work\/avidia\/.+\.webp$/);
    expect(screen.getAllByRole("img", { name: s.alt }).length).toBeGreaterThan(0);
  }
});

test("the findings, decisions, accessibility and tokens are real tables with headers", () => {
  render(<AvidiaCase />);
  const tables = screen.getAllByRole("table");
  expect(tables).toHaveLength(4);
  for (const t of tables) expect(within(t).getAllByRole("columnheader").length).toBeGreaterThanOrEqual(3);
  expect(within(tables[0]!).getAllByRole("row")).toHaveLength(AVIDIA.findings.length + 1);
});

test("the original app's screenshots stay out (one shows a real-looking email)", () => {
  render(<AvidiaCase />);
  for (const img of screen.getAllByRole("img")) expect(img.getAttribute("src")).toMatch(/^\/work\/avidia\//);
});
