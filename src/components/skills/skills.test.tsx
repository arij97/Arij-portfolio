import { render, screen, within } from "@testing-library/react";
import { AREAS } from "./skills-data";
import { Skills, activeIndex, nearestToCentre, trackProgress } from "./skills";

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
  render(<Skills />);
  expect(within(panels()[3]).getByText("Prompt Engineering")).toBeInTheDocument();
});

describe("focus track", () => {
  test("no JS APIs: a plain layout, nothing pinned or blurred", () => {
    vi.stubGlobal("matchMedia", undefined);
    render(<Skills />);
    expect(section()).toHaveAttribute("data-mode", "static");
    expect(screen.getByTestId("skills-run").style.height).toBe("");
  });

  test("desktop with motion: pinned, sliding sideways, first panel in focus", () => {
    media({ wide: true, reduced: false });
    render(<Skills />);
    expect(section()).toHaveAttribute("data-mode", "track");
    expect(screen.getByTestId("skills-run").style.height).not.toBe("");
    expect(panels().map((p) => p.dataset.active)).toEqual(["true", "false", "false", "false", "false"]);
  });

  test("phones: a swipe row, no pinning", () => {
    media({ wide: false, reduced: false });
    render(<Skills />);
    expect(section()).toHaveAttribute("data-mode", "swipe");
    expect(screen.getByTestId("skills-run").style.height).toBe("");
  });

  test("reduced motion: plain layout, all sharp", () => {
    media({ wide: true, reduced: true });
    render(<Skills />);
    expect(section()).toHaveAttribute("data-mode", "static");
    expect(panels().every((p) => p.dataset.active === undefined)).toBe(true);
  });

  test("the counter and progress line are decorative", () => {
    media({ wide: true, reduced: false });
    render(<Skills />);
    expect(screen.getByTestId("skills-progress").closest('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe("track maths", () => {
  test("progress runs 0 to 1 while the pinned section scrolls past", () => {
    // section 4000px tall, viewport 1000px: 3000px of scroll drives the track
    expect(trackProgress(0, 4000, 1000)).toBe(0);
    expect(trackProgress(-1500, 4000, 1000)).toBeCloseTo(0.5);
    expect(trackProgress(-3000, 4000, 1000)).toBe(1);
    expect(trackProgress(500, 4000, 1000)).toBe(0);
    expect(trackProgress(-9000, 4000, 1000)).toBe(1);
  });

  test("swipe row: the panel whose centre is nearest the row's centre is in focus", () => {
    expect(nearestToCentre([150, 450, 750], 160)).toBe(0);
    expect(nearestToCentre([150, 450, 750], 470)).toBe(1);
    expect(nearestToCentre([150, 450, 750], 900)).toBe(2);
  });

  test("the panel in focus is the nearest to the middle", () => {
    expect(activeIndex(0, 5)).toBe(0);
    expect(activeIndex(0.5, 5)).toBe(2);
    expect(activeIndex(0.9, 5)).toBe(4);
    expect(activeIndex(1, 5)).toBe(4);
  });
});

describe("daily toolkit: the tools, made obvious", () => {
  test("AI tools lead, each with what it's used for, in the accent", async () => {
    const { AI_TOOLS } = await import("./skills-data");
    render(<Skills />);
    const ai = screen.getByRole("list", { name: "AI tools" });
    const items = within(ai).getAllByRole("listitem");
    expect(items.map((li) => within(li).getByRole("heading", { level: 4 }).textContent)).toEqual(
      AI_TOOLS.map((t) => t.name),
    );
    AI_TOOLS.forEach((t, i) => expect(within(items[i]).getByText(t.use)).toBeInTheDocument());
    // Frosted glass tiles (glassmorphism), white text over a dimmed glow
    for (const li of items) expect(li).toHaveClass("toolkit-tile", "backdrop-blur-xl", "text-white");
  });

  test("a moving accent glow sits behind the glass tiles, decorative only", () => {
    render(<Skills />);
    const glow = screen.getByTestId("toolkit-glow");
    expect(glow).toHaveAttribute("aria-hidden", "true");
    expect(glow).toHaveClass("pointer-events-none");
  });

  test("tiles start sharp (no JS = never stuck blurred) and come into focus one after another", () => {
    render(<Skills />);
    const ai = screen.getByRole("list", { name: "AI tools" });
    expect(ai.closest('[data-focus="out"]')).toBeNull();
    const delays = within(ai).getAllByRole("listitem").map((li) => li.style.getPropertyValue("--i"));
    expect(delays).toEqual(["0", "1", "2", "3"]);
  });

  test("the other tools sit in three labelled groups, each read by name once", async () => {
    const { TOOL_GROUPS } = await import("./skills-data");
    render(<Skills />);
    for (const g of TOOL_GROUPS) {
      const list = screen.getByRole("list", { name: `${g.label} tools` });
      expect(within(list).getAllByRole("listitem").map((li) => li.querySelector("[data-name]")?.textContent)).toEqual(
        g.tools.map((t) => t.name),
      );
    }
  });

  test("each chip shows its logo, or its initials when Simple Icons has no logo, both decorative", async () => {
    const { TOOL_GROUPS } = await import("./skills-data");
    render(<Skills />);
    const chips = TOOL_GROUPS.flatMap((g) =>
      within(screen.getByRole("list", { name: `${g.label} tools` })).getAllByRole("listitem"),
    );
    const tools = TOOL_GROUPS.flatMap((g) => g.tools);
    chips.forEach((chip, i) => {
      const mark = chip.querySelector("[data-mark]")!;
      expect(mark).toHaveAttribute("aria-hidden", "true");
      expect(mark.getAttribute("data-mark")).toBe(tools[i].logo ? "logo" : "initials");
      expect(chip).toHaveClass("toolkit-chip", "backdrop-blur-xl");
    });
  });

  test("the toolkit has its own heading", () => {
    render(<Skills />);
    expect(screen.getByRole("heading", { level: 3, name: "Daily toolkit" })).toBeInTheDocument();
  });
});

test("phones: the swipe row can be reached and scrolled with the keyboard (WCAG 2.1.1)", () => {
  media({ wide: false, reduced: false });
  render(<Skills />);
  const row = screen.getByRole("list", { name: "Capabilities" });
  expect(row).toHaveAttribute("tabindex", "0");
});

test("desktop: the pinned track is driven by page scroll, so the row itself isn't a tab stop", () => {
  media({ wide: true, reduced: false });
  render(<Skills />);
  expect(screen.getByRole("list", { name: "Capabilities" })).not.toHaveAttribute("tabindex");
});
