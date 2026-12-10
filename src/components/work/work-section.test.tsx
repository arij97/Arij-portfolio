import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ASK_EVENT } from "@/components/assistant/ask";
import { PROJECTS } from "./projects";
import { WorkSection } from "./work-section";

test("projects run from most to least important, as agreed", () => {
  expect(PROJECTS.map((p) => p.title)).toEqual([
    "ClearCompany · Design System",
    "KORA · Cortex",
    "EY Canada · GenAI Data Modernization",
    "EY Luxembourg · Tax & Compliance",
    "Deraya Libya · Website Redesign",
  ]);
  expect(PROJECTS.map((p) => p.weight)).toEqual(["featured", "featured", "medium", "medium", "compact"]);
});

test("the section is the #work anchor the navbar links to, with its own heading", () => {
  render(<WorkSection />);
  const section = screen.getByRole("region", { name: "Selected work" });
  expect(section).toHaveAttribute("id", "work");
});

test("each project is a level-3 heading in ranked order", () => {
  render(<WorkSection />);
  expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(
    PROJECTS.map((p) => p.title),
  );
});

test("the featured project tells its Blur → Explore → Focus story", () => {
  render(<WorkSection />);
  const featured = screen.getByRole("article", { name: PROJECTS[0].title });
  for (const term of ["Blur", "Explore", "Focus"]) {
    expect(within(featured).getByText(term)).toBeInTheDocument();
  }
});

test("every featured project tells its full Blur → Explore → Focus story", () => {
  render(<WorkSection />);
  for (const p of PROJECTS.filter((x) => x.weight === "featured")) {
    const card = screen.getByRole("article", { name: p.title });
    for (const text of [p.blur, p.explore, p.focus]) {
      expect(within(card).getByText(text)).toBeInTheDocument();
    }
  }
});

test("every project has one screenshot slot", () => {
  render(<WorkSection />);
  expect(screen.getAllByTestId("work-preview")).toHaveLength(PROJECTS.length);
});

test("every project says its case study is coming, honestly, and isn't a dead link", () => {
  render(<WorkSection />);
  expect(screen.getAllByText("Case study soon")).toHaveLength(PROJECTS.length);
  expect(screen.queryAllByRole("link")).toHaveLength(0);
});

test("each project can be unblurred by asking the assistant about it", async () => {
  const user = userEvent.setup();
  const heard: string[] = [];
  const listen = (e: Event) => heard.push((e as CustomEvent<string>).detail);
  window.addEventListener(ASK_EVENT, listen);
  render(<WorkSection />);
  const card = screen.getByRole("article", { name: PROJECTS[1].title });
  await user.click(within(card).getByRole("button", { name: `Ask about this project: ${PROJECTS[1].title}` }));
  window.removeEventListener(ASK_EVENT, listen);
  expect(heard).toEqual([`Tell me about Arij's work on ${PROJECTS[1].title}.`]);
  expect(screen.getAllByRole("button", { name: /^Ask about this project: / })).toHaveLength(PROJECTS.length);
});

test("decorative previews are hidden from screen readers", () => {
  render(<WorkSection />);
  for (const el of screen.getAllByTestId("work-preview")) {
    expect(el).toHaveAttribute("aria-hidden", "true");
  }
});

describe("all five at once, sized by importance", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("one grid holds every project, no pinned reel or swipe row", () => {
    render(<WorkSection />);
    const grid = screen.getByTestId("work-grid");
    expect(within(grid).getAllByRole("article")).toHaveLength(PROJECTS.length);
    expect(screen.queryByTestId("reel-run")).toBeNull();
    expect(screen.queryByRole("region", { name: /swipe/i })).toBeNull();
  });

  test("ClearCompany takes the biggest tile; KORA sits beside it; the rest share a row", () => {
    render(<WorkSection />);
    const tile = (i: number) => screen.getByRole("article", { name: PROJECTS[i]!.title });
    expect(tile(0).className).toContain("lg:col-span-2");
    expect(tile(1).className).not.toContain("lg:col-span-2");
    for (const i of [2, 3, 4]) expect(tile(i).className).not.toContain("lg:col-span-2");
  });

  test("the two featured projects lead, with bigger titles and the full story", () => {
    render(<WorkSection />);
    const articles = screen.getAllByRole("article");
    const featured = articles.filter((a) => a.dataset.weight === "featured");
    expect(featured.map((a) => a.getAttribute("aria-labelledby"))).toEqual(["work-0", "work-1"]);
    for (const a of featured) {
      expect(within(a).getByText(/Featured/)).toBeInTheDocument();
      expect(within(a).getByRole("heading").className).toContain("lg:text-5xl");
      expect(within(a).getByText("Explore")).toBeInTheDocument();
    }
    for (const a of articles.filter((x) => x.dataset.weight !== "featured")) {
      expect(within(a).getByRole("heading").className).not.toContain("lg:text-5xl");
      expect(within(a).queryByText("Explore")).toBeNull();
    }
  });

  test("the others tell a short Blur → Focus story", () => {
    render(<WorkSection />);
    for (const p of PROJECTS.filter((x) => x.weight !== "featured")) {
      const card = screen.getByRole("article", { name: p.title });
      expect(within(card).getByText(p.blur)).toBeInTheDocument();
      expect(within(card).getByText(p.focus)).toBeInTheDocument();
    }
  });

  test("tiles start sharp (no JS = never stuck blurred), then come into focus once seen", () => {
    const watchers = new Map<Element, () => void>();
    class FakeIO {
      constructor(private cb: IntersectionObserverCallback) {}
      observe(el: Element) {
        watchers.set(el, () =>
          this.cb([{ isIntersecting: true, target: el } as IntersectionObserverEntry], this as never),
        );
      }
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", FakeIO);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    render(<WorkSection />);
    const card = screen.getByRole("article", { name: PROJECTS[0].title });
    expect(card).toHaveAttribute("data-focus", "out");
    act(() => watchers.get(card)?.());
    expect(card).toHaveAttribute("data-focus", "in");
  });

  test("tiles arrive one after another", () => {
    render(<WorkSection />);
    const delays = screen.getAllByRole("article").map((a) => a.style.transitionDelay);
    expect(delays[0]).toBe("0ms");
    expect(new Set(delays).size).toBe(PROJECTS.length);
  });

  test("reduced motion: every tile simply sharp", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<WorkSection />);
    for (const a of screen.getAllByRole("article")) expect(a).toHaveAttribute("data-focus", "in");
  });
});

test("Ask buttons: the spoken name starts with the visible words, and the target is 44px (WCAG 2.5.3, 2.5.8)", () => {
  render(<WorkSection />);
  for (const b of screen.getAllByRole("button", { name: /^Ask about this project/ })) {
    expect(b).toHaveAccessibleName(expect.stringMatching(/^Ask about this project: /));
    expect(b.className).toContain("min-h-11");
  }
});
