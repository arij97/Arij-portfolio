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

test("the second featured card mirrors the first: preview on the right from md up", () => {
  render(<WorkSection />);
  const [first, second] = PROJECTS.filter((x) => x.weight === "featured");
  const firstPreview = within(screen.getByRole("article", { name: first.title })).getByTestId("work-preview");
  const secondPreview = within(screen.getByRole("article", { name: second.title })).getByTestId("work-preview");
  expect(firstPreview.className).not.toContain("md:order-last");
  expect(secondPreview.className).toContain("md:order-last");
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

describe("blur to focus on every card", () => {
  test("medium cards tell a mini Blur → Focus story", () => {
    render(<WorkSection />);
    for (const p of PROJECTS.filter((x) => x.weight === "medium")) {
      const card = screen.getByRole("article", { name: p.title });
      expect(within(card).getByText("Blur")).toBeInTheDocument();
      expect(within(card).getByText("Focus")).toBeInTheDocument();
      expect(within(card).getByText(p.blur)).toBeInTheDocument();
      expect(within(card).getByText(p.focus)).toBeInTheDocument();
    }
  });

  test("cards start sharp (no JS = never stuck blurred), then sharpen into view once seen", () => {
    // One observer per card: remember which callback watches which element.
    const watchers = new Map<Element, () => void>();
    const trigger = (el: Element) => watchers.get(el)?.();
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
    // After mount, waiting to come into view: out of focus
    expect(card).toHaveAttribute("data-focus", "out");
    // Scrolled into view: in focus, and stays that way
    act(() => trigger(card));
    expect(card).toHaveAttribute("data-focus", "in");
    vi.unstubAllGlobals();
  });

  test("reduced motion: cards are simply sharp", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<WorkSection />);
    expect(screen.getByRole("article", { name: PROJECTS[0].title })).toHaveAttribute("data-focus", "in");
    vi.unstubAllGlobals();
  });
});

test("Ask buttons: the spoken name starts with the visible words, and the target is 44px (WCAG 2.5.3, 2.5.8)", () => {
  render(<WorkSection />);
  for (const b of screen.getAllByRole("button", { name: /^Ask about this project/ })) {
    expect(b).toHaveAccessibleName(expect.stringMatching(/^Ask about this project: /));
    expect(b.className).toContain("min-h-11");
  }
});
