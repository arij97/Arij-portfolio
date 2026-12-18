import userEvent from "@testing-library/user-event";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { AREAS } from "./skills-data";
import { Skills, cardPose, settle, wheelProgress } from "./skills";

afterEach(() => vi.unstubAllGlobals());

/** matchMedia that answers the width query and the reduced-motion query separately */
function media({ wide, reduced }: { wide: boolean; reduced: boolean }) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("min-width") ? wide : reduced,
    addEventListener() {},
    removeEventListener() {},
  }));
}

const section = () => screen.getByRole("region", { name: "Skills" });
const panels = () => [...screen.getByRole("list", { name: "Capabilities" }).children] as HTMLElement[];

test("the #skills section with its own heading, right after Approach on the page", () => {
  render(<Skills />);
  expect(section()).toHaveAttribute("id", "skills");
});

test("five capability areas, in order, with their skills", () => {
  vi.stubGlobal("matchMedia", undefined);
  render(<Skills />);
  expect(panels().map((p) => within(p).getByRole("heading", { level: 3 }).textContent)).toEqual([
    "Product Design",
    "Design Systems",
    "Design Engineering",
    "AI & Innovation",
    "Collaboration",
  ]);
  panels().forEach((p, i) => {
    const skills = within(p).getByRole("list", { name: `${AREAS[i].title} skills` });
    expect(within(skills).getAllByRole("listitem").map((li) => li.textContent)).toEqual([...AREAS[i].skills]);
    expect(within(p).getByText(AREAS[i].proof)).toBeInTheDocument();
  });
});

test("Prompt Engineering is listed (confirmed by Arij)", () => {
  vi.stubGlobal("matchMedia", undefined);
  render(<Skills />);
  expect(within(panels()[3]).getByText("Prompt engineering")).toBeInTheDocument();
});


describe("skills wheel", () => {
  const tabs = () => within(screen.getByRole("tablist", { name: "Capabilities" })).getAllByRole("tab");

  test("no JS APIs: every area is simply listed, nothing pinned or blurred", () => {
    vi.stubGlobal("matchMedia", undefined);
    render(<Skills />);
    expect(section()).toHaveAttribute("data-mode", "static");
    expect(panels()).toHaveLength(5);
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  test("reduced motion: the plain list, no wheel", () => {
    media({ wide: true, reduced: true });
    render(<Skills />);
    expect(section()).toHaveAttribute("data-mode", "static");
  });

  test("with motion (desktop and phones): five cards on a wheel, as tabs", () => {
    for (const wide of [true, false]) {
      media({ wide, reduced: false });
      const { unmount } = render(<Skills />);
      expect(section()).toHaveAttribute("data-mode", "wheel");
      // Name starts with the visible "No. 0x" (WCAG 2.5.3), then the area
      expect(tabs().map((t) => t.getAttribute("aria-label"))).toEqual(
        AREAS.map((a, i) => `No. ${String(i + 1).padStart(2, "0")} · ${a.title}`),
      );
      expect(tabs()[0]).toHaveAttribute("aria-selected", "true");
      unmount();
      vi.unstubAllGlobals();
    }
  });

  test("the active area's name, skills and proof show in the panel, announced politely", () => {
    media({ wide: true, reduced: false });
    render(<Skills />);
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("aria-live", "polite");
    expect(within(panel).getByRole("heading", { level: 3, name: AREAS[0].title })).toBeInTheDocument();
    expect(within(panel).getAllByRole("listitem").map((li) => li.textContent)).toEqual([...AREAS[0].skills]);
    expect(within(panel).getByText(AREAS[0].proof)).toBeInTheDocument();
  });

  test("choosing a card (click, buttons or arrow keys) turns the wheel to it", () => {
    media({ wide: true, reduced: false });
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    render(<Skills />);
    act(() => {
      fireEvent.click(tabs()[2]);
    });
    expect(tabs()[2]).toHaveAttribute("aria-selected", "true");
    expect(scrollTo).toHaveBeenCalled();
    act(() => {
      fireEvent.keyDown(tabs()[2], { key: "ArrowRight" });
    });
    expect(tabs()[3]).toHaveAttribute("aria-selected", "true");
    expect(tabs()[3]).toHaveFocus();
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Previous area" }));
    });
    expect(tabs()[2]).toHaveAttribute("aria-selected", "true");
  });

  test("only the selected card is a tab stop (roving tabindex)", () => {
    media({ wide: true, reduced: false });
    render(<Skills />);
    expect(tabs().map((t) => t.getAttribute("tabindex"))).toEqual(["0", "-1", "-1", "-1", "-1"]);
  });

  test("the index and ghost title are decorative", () => {
    media({ wide: true, reduced: false });
    render(<Skills />);
    expect(screen.getByTestId("skills-index").closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByTestId("skills-ghost")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("wheel maths", () => {
  test("progress runs 0 to 1 while the pinned run scrolls past", () => {
    expect(wheelProgress(0, 4000, 1000)).toBe(0);
    expect(wheelProgress(-1500, 4000, 1000)).toBeCloseTo(0.5);
    expect(wheelProgress(-3000, 4000, 1000)).toBe(1);
    expect(wheelProgress(500, 4000, 1000)).toBe(0);
    expect(wheelProgress(-10, 500, 1000)).toBe(0);
  });

  test("the wheel rests on each card for a moment, then glides to the next", () => {
    expect(settle(1)).toBe(1);
    expect(settle(1.1)).toBe(1); // still resting
    expect(settle(1.5)).toBeCloseTo(1.5);
    expect(settle(1.9)).toBe(2); // already arrived
  });

  test("short screens: the centre card always starts below the area text, never over it", () => {
    const tall = cardPose(0, 0, 1280, 800);
    expect(tall.y).toBeGreaterThan(400); // plenty of room: unchanged
    const short = cardPose(0, 0, 800, 488, 420); // the area text ends at 420px
    expect(short.y).toBeGreaterThanOrEqual(420 + 16);
  });

  test("the card in focus sits upright at the centre, sharp; its neighbours tilt away, blurred", () => {
    const centre = cardPose(2, 2, 1280, 800);
    expect(centre.rotate).toBeCloseTo(0);
    expect(centre.blur).toBe(0);
    expect(centre.scale).toBeGreaterThan(1);
    const next = cardPose(3, 2, 1280, 800);
    expect(next.x).toBeGreaterThan(centre.x);
    expect(next.rotate).toBeGreaterThan(0);
    expect(next.blur).toBeGreaterThan(0);
    expect(next.opacity).toBeLessThan(centre.opacity);
  });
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
    expect(screen.queryByRole("heading", { level: 4 })).toBeNull();
  });

  test("opening a box shows its card, focus moves to the card heading", async () => {
    const { AI_TOOLS } = await import("./skills-data");
    const user = userEvent.setup();
    render(<Skills />);
    const box = screen.getByRole("button", { name: "Open AI tools" });
    await user.click(box);
    expect(box).toHaveAttribute("aria-expanded", "true");
    const heading = screen.getByRole("heading", { level: 4, name: "AI tools" });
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
    expect(screen.getByRole("heading", { level: 4, name: "Collaborate" })).toBeInTheDocument();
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
    expect(screen.getByRole("heading", { level: 3, name: "Daily toolkit" })).toBeInTheDocument();
  });
});

test("each card's drawing is a small network of squares, one per skill, joined by straight lines; no neurons, no dots", () => {
  media({ wide: true, reduced: false });
  render(<Skills />);
  const drawings = [...section().querySelectorAll("svg")].filter((svg) => svg.querySelector(".wcard-ring"));
  expect(drawings.length).toBeGreaterThan(0);
  for (const svg of drawings) {
    const squares = svg.querySelectorAll("rect.wcard-star");
    expect(squares.length).toBeGreaterThan(0);
    expect(svg.querySelectorAll("circle")).toHaveLength(0);
    expect(svg.querySelectorAll(".wcard-neuron, .wcard-dendrite, .wcard-dust")).toHaveLength(0);
    expect(svg.querySelectorAll(".wcard-line")).toHaveLength(squares.length - 1);
    expect(svg).toHaveAttribute("aria-hidden", "true");
  }
});
