import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@testing-library/react";
import { Skills } from "./skills";

afterEach(() => vi.unstubAllGlobals());

test("the #skills section is now just the daily toolkit, named by its heading (no 'Skills' word)", () => {
  render(<Skills />);
  const section = screen.getByRole("region", { name: "Daily toolkit" });
  expect(section).toHaveAttribute("id", "skills");
  expect(screen.queryByText("Skills")).toBeNull();
  expect(screen.queryByRole("tablist")).toBeNull(); // the cards moved to the hero
});

describe("daily toolkit: a yard of boxes", () => {
  const BOXES = ["AI tools", "Design", "Build", "Collaborate"];

  test("the tool lists, as Arij asked", async () => {
    const { AI_TOOLS, TOOL_GROUPS } = await import("./skills-data");
    expect(AI_TOOLS.map((t) => t.name)).toEqual([
      "Claude",
      "Claude Code",
      "Cursor",
      "Codex",
      "Antigravity",
      "Grok",
      "Granola",
      "Vibe coding",
    ]);
    const names = TOOL_GROUPS.flatMap((g) => g.tools.map((t) => t.name));
    for (const gone of ["VS Code", "Storybook", "Style Dictionary"]) expect(names).not.toContain(gone);
    expect(TOOL_GROUPS.find((g) => g.label === "Collaborate")!.tools.map((t) => t.name)).toContain("Claude Design");
  });

  test("four boxes, each a real button that says it opens, closed to start", () => {
    render(<Skills />);
    for (const b of BOXES) {
      const box = screen.getByRole("button", { name: `Open ${b}` });
      expect(box).toHaveAttribute("aria-expanded", "false");
      expect(box).toHaveAttribute("aria-controls", "toolkit-card");
    }
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
  });

  test("opening a box shows its card, focus moves to the card heading", async () => {
    const { AI_TOOLS } = await import("./skills-data");
    const user = userEvent.setup();
    render(<Skills />);
    const box = screen.getByRole("button", { name: "Open AI tools" });
    await user.click(box);
    expect(box).toHaveAttribute("aria-expanded", "true");
    const heading = screen.getByRole("heading", { level: 3, name: "AI tools" });
    expect(heading).toHaveFocus();
    const card = document.getElementById("toolkit-card")!;
    for (const t of AI_TOOLS) {
      expect(within(card).getByText(t.name)).toBeInTheDocument();
      expect(within(card).getByText(t.use)).toBeInTheDocument();
    }
  });

  test("Close or Escape shuts it and puts focus back on the box", async () => {
    const user = userEvent.setup();
    render(<Skills />);
    const box = screen.getByRole("button", { name: "Open Build" });
    await user.click(box);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(box).toHaveAttribute("aria-expanded", "false");
    expect(box).toHaveFocus();
    await user.click(box);
    await user.keyboard("{Escape}");
    expect(box).toHaveAttribute("aria-expanded", "false");
    expect(box).toHaveFocus();
  });

  test("opening another box swaps the card", async () => {
    const user = userEvent.setup();
    render(<Skills />);
    await user.click(screen.getByRole("button", { name: "Open Design" }));
    await user.click(screen.getByRole("button", { name: "Open Collaborate" }));
    expect(screen.getByRole("heading", { level: 3, name: "Collaborate" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Design" })).toHaveAttribute("aria-expanded", "false");
  });

  test("tool marks (logo or initials) are decorative; each tool is read by name once", async () => {
    const { TOOL_GROUPS } = await import("./skills-data");
    const user = userEvent.setup();
    render(<Skills />);
    await user.click(screen.getByRole("button", { name: "Open Design" }));
    const list = screen.getByRole("list", { name: "Design tools" });
    const items = within(list).getAllByRole("listitem");
    expect(items.map((li) => li.querySelector("[data-name]")?.textContent)).toEqual(
      TOOL_GROUPS[0]!.tools.map((t) => t.name),
    );
    for (const li of items) expect(li.querySelector("[data-mark]")).toHaveAttribute("aria-hidden", "true");
  });

  test("boxes are at least 44px to tap, with a visible focus ring", () => {
    render(<Skills />);
    for (const b of BOXES) {
      const cls = screen.getByRole("button", { name: `Open ${b}` }).className;
      // min-h-28 / min-h-36 on phones (7rem, 9rem): well over 44px
      expect(cls).toMatch(/min-h-(28|36)/);
      expect(cls).toContain("focus-visible:outline");
    }
  });

  test("the toolkit has its own heading", () => {
    render(<Skills />);
    expect(screen.getByRole("heading", { level: 2, name: "Daily toolkit" })).toBeInTheDocument();
  });
});
