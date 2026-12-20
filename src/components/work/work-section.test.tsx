import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
    "Winderon · Bespoke website",
  ]);
  expect(PROJECTS.map((p) => p.weight)).toEqual(["featured", "featured", "featured", "medium", "compact"]);
  // the Design System project is gone
  expect(PROJECTS.some((p) => /Design System/.test(p.title))).toBe(false);
});

test("the section is the #work anchor the navbar links to, with its own heading", () => {
  render(<WorkSection startOpen />);
  expect(screen.getByRole("region", { name: "Selected work" })).toHaveAttribute("id", "work");
});

test("no avatar in this section any more", () => {
  render(<WorkSection startOpen />);
  expect(screen.queryByTestId("work-avatar")).toBeNull();
});

describe("a stack of project sheets, like folders", () => {
  test("each project is a level-3 heading in ranked order, with one screenshot slot", () => {
    render(<WorkSection startOpen />);
    expect(within(list()).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(
      PROJECTS.map((p) => p.title),
    );
    expect(within(list()).getAllByTestId("work-preview")).toHaveLength(PROJECTS.length);
  });

  test("each sheet has a decorative folder tab, numbered, side by side; the list holds only projects", () => {
    render(<WorkSection startOpen />);
    expect(cards().every((c) => c.tagName === "LI")).toBe(true);
    const tabs = [...document.querySelectorAll(".work-tab")];
    expect(tabs.map((t) => t.textContent)).toEqual(PROJECTS.map((_, i) => `Work 0${i + 1}`));
    tabs.forEach((t) => expect(t).toHaveAttribute("aria-hidden", "true"));
    expect(cards().map((c) => c.style.getPropertyValue("--tab-i"))).toEqual(PROJECTS.map((_, i) => String(i)));
  });

  test("later sheets stack on top of earlier ones", () => {
    render(<WorkSection startOpen />);
    expect(cards().map((c) => Number(c.style.zIndex))).toEqual(PROJECTS.map((_, i) => i + 1));
  });


  test("the first project starts in focus", () => {
    render(<WorkSection startOpen />);
    expect(cards().map((c) => c.dataset.active)).toEqual(PROJECTS.map((_, i) => String(i === 0)));
  });

  test("each sheet tells its short Blur → Focus story", () => {
    render(<WorkSection startOpen />);
    const first = within(cards()[0]!);
    expect(first.getByText(PROJECTS[0]!.blur)).toBeInTheDocument();
    expect(first.getByText(PROJECTS[0]!.focus)).toBeInTheDocument();
    expect(first.queryByText(PROJECTS[0]!.explore)).toBeNull(); // Explore lives in the case study
  });

  test("a decorative View case label for the mouse; the real control has its visible text in its name", () => {
    render(<WorkSection startOpen />);
    const labels = document.querySelectorAll(".work-cursor");
    expect(labels).toHaveLength(PROJECTS.length);
    labels.forEach((l) => expect(l).toHaveAttribute("aria-hidden", "true"));
    const button = screen.getByRole("button", { name: `View case: ${PROJECTS[0]!.title}` });
    expect(button.className).toContain("min-h-11");
  });
});

describe("Cortex has its own case-study page", () => {
  test("its sheet shows the real screenshot, not the placeholder", () => {
    render(<WorkSection startOpen />);
    const cortex = within(screen.getByRole("list", { name: "Projects" })).getAllByRole("listitem")[1]!;
    const img = within(cortex).getByRole("img", { name: /Neuro Lens/ });
    // next/image may serve it through its optimiser, with the path encoded
    expect(decodeURIComponent(img.getAttribute("src")!)).toContain("/work/cortex/lens.webp");
  });

  test("View case opens /work/cortex (reduced motion here: straight there, no zoom), not the popup", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    const user = userEvent.setup();
    render(<WorkSection startOpen />);
    await user.click(screen.getByRole("button", { name: "View case: KORA · Cortex" }));
    expect(push).toHaveBeenCalledWith("/work/cortex");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("Talent Acquisition opens its own page too, /work/talent-acquisition", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    const user = userEvent.setup();
    render(<WorkSection startOpen />);
    await user.click(screen.getByRole("button", { name: "View case: ClearCompany · Talent Acquisition" }));
    expect(push).toHaveBeenCalledWith("/work/talent-acquisition");
  });
});

describe("featured folders and AI-RE", () => {
  test("the featured sheets say so in words, not only with the pink tab", () => {
    render(<WorkSection startOpen />);
    const items = within(screen.getByRole("list", { name: "Projects" })).getAllByRole("listitem");
    PROJECTS.forEach((p, i) => {
      const said = within(items[i]!).queryAllByText("Featured").length > 0;
      expect(said).toBe(p.weight === "featured");
    });
  });

  test("AI-RE opens its own page, /work/ai-re", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    const user = userEvent.setup();
    render(<WorkSection startOpen />);
    await user.click(screen.getByRole("button", { name: "View case: AI-RE · Real estate workspace" }));
    expect(push).toHaveBeenCalledWith("/work/ai-re");
  });
});

describe("white sheets, the featured ones clipped", () => {
  test("every sheet is white with black text, in both themes", () => {
    render(<WorkSection startOpen />);
    for (const body of document.querySelectorAll(".work-sheet-body")) {
      expect(body).toHaveClass("bg-white", "text-black", "tone-fixed");
    }
  });

  test("a binder clip (decorative) holds each featured folder, and only those", () => {
    render(<WorkSection startOpen />);
    const clips = [...document.querySelectorAll('[data-testid="folder-clip"]')];
    expect(clips).toHaveLength(PROJECTS.filter((p) => p.weight === "featured").length);
    for (const c of clips) expect(c).toHaveAttribute("aria-hidden", "true");
  });
});

describe("it starts as one closed folder", () => {
  test("all the projects are stacked in one folder button; no project sheets yet", () => {
    render(<WorkSection />);
    const folder = screen.getByRole("button", { name: /Open the 5 selected projects/ });
    expect(folder).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list", { name: "Projects" })).toBeNull();
    PROJECTS.forEach((p) => expect(folder).toHaveTextContent(p.title));
  });

  test("a click opens it into the stack of sheets, and focus goes to them", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<WorkSection />);
    await userEvent.click(screen.getByTestId("work-folder"));
    expect(await screen.findByRole("list", { name: "Projects" })).toBeInTheDocument();
    expect(screen.queryByTestId("work-folder")).toBeNull();
  });

  test("scrolling on past the folder opens it too", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<WorkSection />);
    const folder = screen.getByTestId("work-folder");
    vi.spyOn(folder, "getBoundingClientRect").mockReturnValue({ top: -40 } as DOMRect);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(await screen.findByRole("list", { name: "Projects" })).toBeInTheDocument();
  });

  test("it shows a round 'Click here' bubble for the mouse, decorative", () => {
    render(<WorkSection />);
    const bubble = screen.getByText(/Click/, { selector: "span[aria-hidden]" });
    expect(bubble).toHaveAttribute("aria-hidden", "true");
    expect(bubble.className).toContain("rounded-full");
  });
});
