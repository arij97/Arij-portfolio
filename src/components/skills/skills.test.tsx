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
  expect(within(panels()[3]).getByText("Prompt Engineering")).toBeInTheDocument();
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
