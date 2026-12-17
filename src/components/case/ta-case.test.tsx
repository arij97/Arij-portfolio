import { render, screen, within } from "@testing-library/react";
import { workAnchor } from "@/components/work/projects";
import { TaCase } from "./ta-case";
import { TA } from "./ta-data";

test("the page's one h1 is the project, with its tagline and tags", () => {
  render(<TaCase />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([TA.title]);
  expect(screen.getByText(TA.tagline)).toBeInTheDocument();
  expect(within(screen.getByRole("list", { name: "Tags" })).getAllByRole("listitem")).toHaveLength(3);
});

test("told Blur → Explore → Focus, then how it was made, then the outcome", () => {
  render(<TaCase />);
  expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
    "The problem",
    "Research",
    "AI screening",
    "Built with AI",
    TA.outcome,
  ]);
});

test("the hiring loop: six stages in order, each with its AI idea named for screen readers", () => {
  render(<TaCase />);
  const stages = within(screen.getByRole("list", { name: "The hiring loop" })).getAllByRole("listitem");
  expect(stages).toHaveLength(6);
  expect(stages[1]).toHaveTextContent(/Apply & screen.*AI idea: An AI interviewer/);
});

test("the screening: three rules, every status and the edge cases", () => {
  render(<TaCase />);
  for (const r of TA.screening.rules) expect(screen.getByText(r.name)).toBeInTheDocument();
  expect(within(screen.getByRole("list", { name: "Screening statuses" })).getAllByRole("listitem")).toHaveLength(5);
  for (const e of TA.screening.edges) expect(screen.getByText(e.name)).toBeInTheDocument();
});

test("nothing internal: no screenshots, customer names, internal tools or roadmap", () => {
  render(<TaCase />);
  expect(document.querySelectorAll("img")).toHaveLength(0);
  expect(document.body.textContent).not.toMatch(
    /ClearCare|OmniFlow|Fork & Flame|Ironwood|Northwind|NinjaHire|Chrysalis|Cecile|boilerplate|2027|Trust Layer|FR-\d|credits|Jordan Lewis/i,
  );
});

test("ways back: to its own sheet in the work and to Let's talk", () => {
  render(<TaCase />);
  for (const a of screen.getAllByRole("link", { name: /All work|Back to the work/ })) {
    expect(a).toHaveAttribute("href", workAnchor("/work/talent-acquisition"));
  }
  expect(workAnchor("/work/talent-acquisition")).toBe("/#work-1");
  for (const a of screen.getAllByRole("link", { name: "Let's talk" })) expect(a).toHaveAttribute("href", "/#contact");
});
