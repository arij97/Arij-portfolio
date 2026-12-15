import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ASK_EVENT } from "@/components/assistant/ask";
import { PROJECTS } from "./projects";
import { WorkSection } from "./work-section";

afterEach(() => vi.unstubAllGlobals());

const list = () => screen.getByRole("list", { name: "Projects" });
const toggle = (i: number) => screen.getByRole("button", { name: PROJECTS[i]!.title });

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
  expect(screen.getByRole("region", { name: "Selected work" })).toHaveAttribute("id", "work");
});

describe("Arij on one side, the list of work on the other", () => {
  test("her avatar stays fixed on one side; it's decorative", () => {
    render(<WorkSection />);
    const avatar = screen.getByTestId("work-avatar");
    expect(avatar).toHaveAttribute("aria-hidden", "true");
    expect(avatar.querySelector("img")).toHaveAttribute("alt", "");
    expect(avatar.className).toContain("sticky");
  });

  test("the projects are a list of level-3 headings in ranked order, each with one screenshot slot", () => {
    render(<WorkSection />);
    expect(within(list()).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(
      PROJECTS.map((p) => p.title),
    );
    expect(within(list()).getAllByTestId("work-preview")).toHaveLength(PROJECTS.length);
    for (const el of within(list()).getAllByTestId("work-preview")) expect(el).toHaveAttribute("aria-hidden", "true");
  });

  test("each project opens and closes in place with a real button", async () => {
    const user = userEvent.setup();
    render(<WorkSection />);
    const b = toggle(0);
    expect(b).toHaveAttribute("aria-expanded", "false");
    await user.click(b);
    expect(b).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(b.getAttribute("aria-controls")!)!;
    for (const t of [PROJECTS[0]!.blur, PROJECTS[0]!.explore, PROJECTS[0]!.focus]) {
      expect(within(panel).getByText(t)).toBeInTheDocument();
    }
    await user.click(b);
    expect(b).toHaveAttribute("aria-expanded", "false");
  });

  test("one open at a time: opening another closes the first", async () => {
    const user = userEvent.setup();
    render(<WorkSection />);
    await user.click(toggle(0));
    await user.click(toggle(2));
    expect(toggle(0)).toHaveAttribute("aria-expanded", "false");
    expect(toggle(2)).toHaveAttribute("aria-expanded", "true");
  });

  test("the others tell a short Blur → Focus story", async () => {
    const user = userEvent.setup();
    render(<WorkSection />);
    await user.click(toggle(3));
    const panel = document.getElementById(toggle(3).getAttribute("aria-controls")!)!;
    expect(within(panel).getByText(PROJECTS[3]!.blur)).toBeInTheDocument();
    expect(within(panel).queryByText("Explore")).toBeNull();
  });

  test("honest state: case study soon, no dead links, and a way to ask the assistant", async () => {
    const heard: string[] = [];
    const listen = (e: Event) => heard.push((e as CustomEvent<string>).detail);
    window.addEventListener(ASK_EVENT, listen);
    const user = userEvent.setup();
    render(<WorkSection />);
    await user.click(toggle(1));
    const panel = document.getElementById(toggle(1).getAttribute("aria-controls")!)!;
    expect(within(panel).getByText("Case study soon")).toBeInTheDocument();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    const ask = within(panel).getByRole("button", { name: `Ask about this project: ${PROJECTS[1]!.title}` });
    expect(ask.className).toContain("min-h-11");
    await user.click(ask);
    window.removeEventListener(ASK_EVENT, listen);
    expect(heard).toEqual([`Tell me about Arij's work on ${PROJECTS[1]!.title}.`]);
  });

  test("reduced motion: she stands still", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    render(<WorkSection />);
    expect(screen.getByTestId("work-avatar")).toHaveAttribute("data-pose", "idle");
  });
});
