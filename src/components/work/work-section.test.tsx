import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ASK_EVENT } from "@/components/assistant/ask";
import { PROJECTS } from "./projects";
import { WorkSection } from "./work-section";

/** The app router, stood in: View case on a project with its own page navigates there */
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, prefetch: vi.fn() }) }));
beforeEach(() => push.mockClear());

afterEach(() => vi.unstubAllGlobals());

const list = () => screen.getByRole("list", { name: "Projects" });
const cards = () => [...list().children] as HTMLElement[];

test("projects run from most to least important, as agreed: the three featured cases first", () => {
  expect(PROJECTS.map((p) => p.title)).toEqual([
    "ClearCompany · Talent Acquisition",
    "KORA · Cortex",
    "AI-RE · Real estate workspace",
    "Avidia · HR mobile app",
    "EY Canada · GenAI Data Modernization",
    "EY Luxembourg · Tax & Compliance",
    "Deraya Libya · Website Redesign",
  ]);
  expect(PROJECTS.map((p) => p.weight)).toEqual(["featured", "featured", "featured", "medium", "medium", "medium", "compact"]);
  // the Design System project is gone
  expect(PROJECTS.some((p) => /Design System/.test(p.title))).toBe(false);
});

test("the section is the #work anchor the navbar links to, with its own heading", () => {
  render(<WorkSection />);
  expect(screen.getByRole("region", { name: "Selected work" })).toHaveAttribute("id", "work");
});

test("no avatar in this section any more", () => {
  render(<WorkSection />);
  expect(screen.queryByTestId("work-avatar")).toBeNull();
});

describe("a stack of project sheets, like folders", () => {
  test("each project is a level-3 heading in ranked order, with one screenshot slot", () => {
    render(<WorkSection />);
    expect(within(list()).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(
      PROJECTS.map((p) => p.title),
    );
    expect(within(list()).getAllByTestId("work-preview")).toHaveLength(PROJECTS.length);
  });

  test("each sheet has a decorative folder tab, numbered, side by side; the list holds only projects", () => {
    render(<WorkSection />);
    expect(cards().every((c) => c.tagName === "LI")).toBe(true);
    const tabs = [...document.querySelectorAll(".work-tab")];
    expect(tabs.map((t) => t.textContent)).toEqual(PROJECTS.map((_, i) => `Work 0${i + 1}`));
    tabs.forEach((t) => expect(t).toHaveAttribute("aria-hidden", "true"));
    expect(cards().map((c) => c.style.getPropertyValue("--tab-i"))).toEqual(PROJECTS.map((_, i) => String(i)));
  });

  test("later sheets stack on top of earlier ones", () => {
    render(<WorkSection />);
    expect(cards().map((c) => Number(c.style.zIndex))).toEqual(PROJECTS.map((_, i) => i + 1));
  });


  test("the first project starts in focus", () => {
    render(<WorkSection />);
    expect(cards().map((c) => c.dataset.active)).toEqual(PROJECTS.map((_, i) => String(i === 0)));
  });

  test("each sheet tells its short Blur → Focus story", () => {
    render(<WorkSection />);
    const first = within(cards()[0]!);
    expect(first.getByText(PROJECTS[0]!.blur)).toBeInTheDocument();
    expect(first.getByText(PROJECTS[0]!.focus)).toBeInTheDocument();
    expect(first.queryByText(PROJECTS[0]!.explore)).toBeNull(); // Explore lives in the case study
  });

  test("a decorative View case label for the mouse; the real control has its visible text in its name", () => {
    render(<WorkSection />);
    const labels = document.querySelectorAll(".work-cursor");
    expect(labels).toHaveLength(PROJECTS.length);
    labels.forEach((l) => expect(l).toHaveAttribute("aria-hidden", "true"));
    const button = screen.getByRole("button", { name: `View case: ${PROJECTS[0]!.title}` });
    expect(button.className).toContain("min-h-11");
  });
});

describe("the case study popover", () => {
  const open = async (i: number) => {
    const user = userEvent.setup();
    render(<WorkSection />);
    const button = screen.getByRole("button", { name: `View case: ${PROJECTS[i]!.title}` });
    await user.click(button);
    return { user, button };
  };

  test("each project opens a modal popover with what Arij did, focus on its heading", async () => {
    await open(4);
    const dialog = screen.getByRole("dialog", { name: PROJECTS[4]!.title });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(within(dialog).getByRole("heading", { level: 3 })).toHaveFocus();
    expect(within(dialog).getByText("What I did")).toBeInTheDocument();
    for (const t of [PROJECTS[4]!.blur, PROJECTS[4]!.focus]) {
      expect(within(dialog).getByText(t)).toBeInTheDocument();
    }
  });

  test("the others show a short Blur → Focus story", async () => {
    await open(4);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(PROJECTS[4]!.blur)).toBeInTheDocument();
    expect(within(dialog).queryByText("Explore")).toBeNull();
  });

  test("honest state: case study soon, no dead links, and a way to ask the assistant", async () => {
    const heard: string[] = [];
    const listen = (e: Event) => heard.push((e as CustomEvent<string>).detail);
    window.addEventListener(ASK_EVENT, listen);
    const { user } = await open(4);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Case study soon")).toBeInTheDocument();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    const ask = within(dialog).getByRole("button", { name: `Ask about this project: ${PROJECTS[4]!.title}` });
    expect(ask.className).toContain("min-h-11");
    await user.click(ask);
    window.removeEventListener(ASK_EVENT, listen);
    expect(heard).toEqual([`Tell me about Arij's work on ${PROJECTS[4]!.title}.`]);
  });

  test("Close or Escape shuts it and returns focus to the card", async () => {
    const { user, button } = await open(4);
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
    await user.click(button);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
  });
});

describe("Cortex has its own case-study page", () => {
  test("its sheet shows the real screenshot, not the placeholder", () => {
    render(<WorkSection />);
    const cortex = within(screen.getByRole("list", { name: "Projects" })).getAllByRole("listitem")[1]!;
    const img = within(cortex).getByRole("img", { name: /Neuro Lens/ });
    // next/image may serve it through its optimiser, with the path encoded
    expect(decodeURIComponent(img.getAttribute("src")!)).toContain("/work/cortex/lens.jpg");
  });

  test("View case opens /work/cortex (reduced motion here: straight there, no zoom), not the popup", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    const user = userEvent.setup();
    render(<WorkSection />);
    await user.click(screen.getByRole("button", { name: "View case: KORA · Cortex" }));
    expect(push).toHaveBeenCalledWith("/work/cortex");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("the other projects still open the popup", async () => {
    const user = userEvent.setup();
    render(<WorkSection />);
    await user.click(screen.getByRole("button", { name: `View case: ${PROJECTS[4]!.title}` }));
    expect(screen.getByRole("dialog", { name: PROJECTS[4]!.title })).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  test("Talent Acquisition opens its own page too, /work/talent-acquisition", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    const user = userEvent.setup();
    render(<WorkSection />);
    await user.click(screen.getByRole("button", { name: "View case: ClearCompany · Talent Acquisition" }));
    expect(push).toHaveBeenCalledWith("/work/talent-acquisition");
  });
});

describe("featured folders and AI-RE", () => {
  test("the featured sheets say so in words, not only with the pink tab", () => {
    render(<WorkSection />);
    const items = within(screen.getByRole("list", { name: "Projects" })).getAllByRole("listitem");
    PROJECTS.forEach((p, i) => {
      const said = within(items[i]!).queryAllByText("Featured").length > 0;
      expect(said).toBe(p.weight === "featured");
    });
  });

  test("AI-RE opens its own page, /work/ai-re", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    const user = userEvent.setup();
    render(<WorkSection />);
    await user.click(screen.getByRole("button", { name: "View case: AI-RE · Real estate workspace" }));
    expect(push).toHaveBeenCalledWith("/work/ai-re");
  });
});

describe("white sheets, the featured ones clipped", () => {
  test("every sheet is white with black text, in both themes", () => {
    render(<WorkSection />);
    for (const body of document.querySelectorAll(".work-sheet-body")) {
      expect(body).toHaveClass("bg-white", "text-black", "tone-fixed");
    }
  });

  test("a binder clip (decorative) holds each featured folder, and only those", () => {
    render(<WorkSection />);
    const clips = [...document.querySelectorAll('[data-testid="folder-clip"]')];
    expect(clips).toHaveLength(PROJECTS.filter((p) => p.weight === "featured").length);
    for (const c of clips) expect(c).toHaveAttribute("aria-hidden", "true");
  });
});
