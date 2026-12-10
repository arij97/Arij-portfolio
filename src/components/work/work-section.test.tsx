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

describe("the focus reel", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** matchMedia: wide screen, reduced motion */
  function media({ wide, reduced }: { wide: boolean; reduced: boolean }) {
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: q.includes("reduce") ? reduced : q.includes("min-width") ? wide : false,
      addEventListener() {},
      removeEventListener() {},
    }));
  }

  test("medium and compact projects tell a short Blur → Focus story", () => {
    render(<WorkSection />);
    for (const p of PROJECTS.filter((x) => x.weight !== "featured")) {
      const card = screen.getByRole("article", { name: p.title });
      expect(within(card).getByText("Blur")).toBeInTheDocument();
      expect(within(card).queryByText("Explore")).toBeNull();
      expect(within(card).getByText(p.focus)).toBeInTheDocument();
    }
  });

  test("importance shows: the two featured projects lead, bigger, with the full story", () => {
    render(<WorkSection />);
    const featured = screen.getAllByRole("article").filter((a) => a.dataset.weight === "featured");
    expect(featured.map((a) => a.getAttribute("aria-labelledby"))).toEqual(["work-0", "work-1"]);
    for (const a of featured) {
      expect(within(a).getByText(/Featured/)).toBeInTheDocument();
      expect(within(a).getByRole("heading").className).toContain("lg:text-5xl");
    }
    const others = screen.getAllByRole("article").filter((a) => a.dataset.weight !== "featured");
    for (const a of others) expect(within(a).getByRole("heading").className).not.toContain("lg:text-5xl");
  });

  test("no JS or reduced motion: a plain list, every project sharp", () => {
    media({ wide: true, reduced: true });
    render(<WorkSection />);
    const reel = screen.getByTestId("work-reel");
    expect(reel).toHaveAttribute("data-mode", "list");
    expect(screen.queryByTestId("reel-run")).toBeNull();
    for (const a of screen.getAllByRole("article")) expect(a).not.toHaveAttribute("data-sharp", "false");
  });

  test("wide screens: the section pins and projects slide past, the first one sharp, counter 01 / 05", () => {
    media({ wide: true, reduced: false });
    render(<WorkSection />);
    expect(screen.getByTestId("work-reel")).toHaveAttribute("data-mode", "reel");
    expect(screen.getByTestId("reel-run")).toBeInTheDocument();
    expect(screen.getByTestId("reel-counter")).toHaveTextContent("01 / 05");
    const [first, second] = screen.getAllByRole("article");
    expect(first).toHaveAttribute("data-sharp", "true");
    expect(second).toHaveAttribute("data-sharp", "false");
  });

  test("keyboard: tabbing into a later project scrolls the page to bring it to the middle", () => {
    media({ wide: true, reduced: false });
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    render(<WorkSection />);
    const card = screen.getByRole("article", { name: PROJECTS[3].title });
    act(() => within(card).getByRole("button").focus());
    expect(scrollTo).toHaveBeenCalled();
  });

  test("phones: a swipe row you can also reach and scroll with the keyboard", () => {
    media({ wide: false, reduced: false });
    render(<WorkSection />);
    expect(screen.getByTestId("work-reel")).toHaveAttribute("data-mode", "swipe");
    const row = screen.getByRole("region", { name: "Projects, swipe sideways" });
    expect(row).toHaveAttribute("tabindex", "0");
  });
});

test("Ask buttons: the spoken name starts with the visible words, and the target is 44px (WCAG 2.5.3, 2.5.8)", () => {
  render(<WorkSection />);
  for (const b of screen.getAllByRole("button", { name: /^Ask about this project/ })) {
    expect(b).toHaveAccessibleName(expect.stringMatching(/^Ask about this project: /));
    expect(b.className).toContain("min-h-11");
  }
});
