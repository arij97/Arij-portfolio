import { render, screen, within } from "@testing-library/react";
import { CortexCase } from "./case-page";
import { workAnchor } from "@/components/work/projects";
import { CORTEX } from "./cortex-data";

test("the page's one h1 is the project, with its tagline and tags", () => {
  render(<CortexCase />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["KORA · Cortex"]);
  expect(screen.getByText(CORTEX.tagline)).toBeInTheDocument();
  expect(within(screen.getByRole("list", { name: "Tags" })).getAllByRole("listitem")).toHaveLength(3);
});

test("told Blur → Explore → Focus, then the outcome", () => {
  render(<CortexCase />);
  expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
    "The problem",
    "Brain-first",
    "What Cortex does",
    CORTEX.outcome,
  ]);
});

test("each tool is a level-3 heading; every screenshot has words for screen readers", () => {
  render(<CortexCase />);
  expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(
    CORTEX.tools.map((t) => t.name),
  );
  const imgs = screen.getAllByRole("img");
  expect(imgs.length).toBeGreaterThanOrEqual(4);
  for (const img of imgs) {
    if (img.tagName !== "IMG") continue;
    expect(img.getAttribute("alt")!.length).toBeGreaterThan(20);
    expect(img.getAttribute("src")).toMatch(/^\/work\/cortex\/.+\.webp$/);
  }
});

test("no screenshots of real client tickets: only Cortex's own example screens", () => {
  render(<CortexCase />);
  const srcs = [...document.querySelectorAll("img")].map((i) => i.getAttribute("src"));
  for (const s of srcs) expect(s).toMatch(/\/(welcome|discovery|lens|flows)\.webp$/);
});

test("ways back: to the work and to Let's talk", () => {
  render(<CortexCase />);
  for (const a of screen.getAllByRole("link", { name: /All work|Back to the work/ })) {
    expect(a).toHaveAttribute("href", workAnchor("/work/cortex"));
  }
  for (const a of screen.getAllByRole("link", { name: "Let's talk" })) expect(a).toHaveAttribute("href", "/#contact");
});
