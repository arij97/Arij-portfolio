import { render, screen, within } from "@testing-library/react";
import { WINDERON } from "./winderon-data";
import { WinderonCase } from "./winderon-case";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

test("one h1, the project's name; each part of the story is a headed section", () => {
  render(<WinderonCase />);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Winderon");
  for (const h of [WINDERON.problem.heading, WINDERON.research.heading, WINDERON.decisions.heading]) {
    expect(screen.getByRole("heading", { level: 2, name: h })).toBeInTheDocument();
  }
});

test("the page audit and the decisions are real tables with row headers", () => {
  render(<WinderonCase />);
  const [audit, decisions] = screen.getAllByRole("table");
  expect(within(audit!).getAllByRole("rowheader").map((r) => r.textContent)).toEqual(WINDERON.research.rows.map((r) => r[0]));
  expect(within(decisions!).getAllByRole("rowheader").map((r) => r.textContent)).toEqual(WINDERON.decisions.rows.map((r) => r[0]));
});

test("it claims no research it didn't do: the research gap is marked [OPEN], as are role and timeline", () => {
  render(<WinderonCase />);
  expect(screen.getByText(/\[OPEN: Winderon\] research/)).toBeInTheDocument();
  expect(screen.getByText("[OPEN: your role on this site]")).toBeInTheDocument();
  expect(screen.getByText("[OPEN: timeline]")).toBeInTheDocument();
});

test("eight key screens, each a real image with words for screen readers and a caption", () => {
  render(<WinderonCase />);
  expect(WINDERON.screens).toHaveLength(8);
  for (const s of WINDERON.screens) {
    expect(s.src).toMatch(/^\/work\/winderon\/.+\.webp$/);
    expect(screen.getAllByRole("img", { name: s.alt }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(s.caption).length).toBeGreaterThan(0);
  }
});

test("a way back to the work and to Let's talk", () => {
  render(<WinderonCase />);
  expect(screen.getAllByRole("link", { name: /All work|Back to the work/ }).length).toBeGreaterThan(0);
  expect(screen.getAllByRole("link", { name: "Let's talk" }).length).toBeGreaterThan(0);
});

test("no address, phone number or email from the agency's site is published", () => {
  render(<WinderonCase />);
  expect(document.body.textContent).not.toMatch(/@winderon|Shelton|WC2H|\+\d{2}/);
});
