import { render, screen, within } from "@testing-library/react";
import { EY_DATA } from "./ey-data-data";
import { EyDataCase } from "./ey-data-case";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

test("one h1, the platform's name; each part of the story is a headed section", () => {
  render(<EyDataCase />);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Data Modernization Platform");
  expect(screen.getByText("Modernizing code with an LLM.")).toBeInTheDocument();
  for (const h of [EY_DATA.problem.heading, EY_DATA.research.heading, EY_DATA.decisions.heading]) {
    expect(screen.getByRole("heading", { level: 2, name: h })).toBeInTheDocument();
  }
});

test("the roles and the decisions are real tables with row headers", () => {
  render(<EyDataCase />);
  const [roles, decisions] = screen.getAllByRole("table");
  expect(within(roles!).getAllByRole("rowheader").map((r) => r.textContent)).toEqual(["Manager", "Developer", "QA"]);
  expect(within(decisions!).getAllByRole("rowheader").map((r) => r.textContent)).toEqual(EY_DATA.decisions.rows.map((r) => r[0]));
});

test("it claims no research it didn't do: the research gap and the QA screens are marked [OPEN]", () => {
  render(<EyDataCase />);
  expect(screen.getByText(/\[OPEN: EY Canada\] research/)).toBeInTheDocument();
  expect(screen.getByText(/\[OPEN: EY Canada\] its screens are still to add/)).toBeInTheDocument();
});

test("five key screens, each a real image from the board with words for screen readers and a caption", () => {
  render(<EyDataCase />);
  expect(EY_DATA.screens).toHaveLength(5);
  for (const s of EY_DATA.screens) {
    expect(s.src).toMatch(/^\/work\/ey-data-modernization\/.+\.jpg$/);
    expect(screen.getAllByRole("img", { name: s.alt }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(s.caption).length).toBeGreaterThan(0);
  }
});

test("a way back to the work and to Let's talk", () => {
  render(<EyDataCase />);
  expect(screen.getAllByRole("link", { name: /All work|Back to the work/ }).length).toBeGreaterThan(0);
  expect(screen.getAllByRole("link", { name: "Let's talk" }).length).toBeGreaterThan(0);
});

test("no email addresses or phone numbers appear on the page", () => {
  render(<EyDataCase />);
  expect(document.body.textContent).not.toMatch(/@\w+\.\w+|\+\d{2}/);
});
