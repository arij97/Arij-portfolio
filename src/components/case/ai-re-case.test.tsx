import { render, screen, within } from "@testing-library/react";
import { AI_RE } from "./ai-re-data";
import { AiReCase } from "./ai-re-case";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

test("one h1, the project's name; each part of the story is a headed section", () => {
  render(<AiReCase />);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("AI-RE");
  for (const h of [AI_RE.problem.heading, AI_RE.personas.heading, AI_RE.journey.heading, AI_RE.ia.heading, AI_RE.decisions.heading]) {
    expect(screen.getByRole("heading", { level: 2, name: h })).toBeInTheDocument();
  }
});

test("the audit's severity is said in words, and the decisions are a real table", () => {
  render(<AiReCase />);
  expect(screen.getAllByText("High").length).toBe(AI_RE.findings.filter((f) => f.severity === "High").length);
  const table = screen.getByRole("table");
  expect(within(table).getAllByRole("rowheader").map((r) => r.textContent)).toEqual(AI_RE.decisions.rows.map((r) => r[0]));
});

test("three personas, five journey steps, eight key screens with captions", () => {
  render(<AiReCase />);
  for (const p of AI_RE.personas.people) expect(screen.getByRole("heading", { level: 3, name: p.name })).toBeInTheDocument();
  for (const s of AI_RE.journey.steps) expect(screen.getByText(s.opportunity)).toBeInTheDocument();
  for (const s of AI_RE.screens) expect(screen.getAllByText(s.caption).length).toBeGreaterThan(0);
});

test("screens not exported yet show a plain placeholder, never a broken image", () => {
  render(<AiReCase />);
  const missing = AI_RE.screens.filter((s) => !s.src).length;
  // the dashboard also leads the page
  expect(screen.queryAllByTestId("screen-placeholder").length).toBe(missing + (AI_RE.screens[2]!.src ? 0 : 1));
});

test("a way back to the work and to Let's talk", () => {
  render(<AiReCase />);
  expect(screen.getAllByRole("link", { name: /All work|Back to the work/ }).length).toBeGreaterThan(0);
  expect(screen.getAllByRole("link", { name: "Let's talk" }).length).toBeGreaterThan(0);
});

test("every key screen is a real image from the canvas, with words for screen readers", () => {
  render(<AiReCase />);
  for (const s of AI_RE.screens) {
    expect(s.src).toMatch(/^\/work\/ai-re\/.+\.webp$/);
    expect(screen.getAllByRole("img", { name: s.alt! }).length).toBeGreaterThan(0);
  }
  expect(screen.queryAllByTestId("screen-placeholder")).toHaveLength(0);
});
