import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ASK_EVENT } from "@/components/assistant/ask";
import { PROJECTS } from "./projects";
import { WorkSection } from "./work-section";

afterEach(() => vi.unstubAllGlobals());

const list = () => screen.getByRole("list", { name: "Projects" });
const cards = () => [...list().children] as HTMLElement[];
const short = (title: string) => title.split(" · ")[0];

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

describe("Arij fixed on one side", () => {
  test("her avatar stays fixed on the left; it's decorative", () => {
    render(<WorkSection />);
    const avatar = screen.getByTestId("work-avatar");
    expect(avatar).toHaveAttribute("aria-hidden", "true");
    expect(avatar.querySelector("img")).toHaveAttribute("alt", "");
    expect(avatar.className).toContain("sticky");
  });
});

describe("the stop-motion slider", () => {
  test("a row of project cards, each a level-3 heading in ranked order, with one screenshot slot", () => {
    render(<WorkSection />);
    expect(within(list()).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(
      PROJECTS.map((p) => p.title),
    );
    expect(within(list()).getAllByTestId("work-preview")).toHaveLength(PROJECTS.length);
  });

  test("the first project starts in the focus square, bigger, with its label", () => {
    render(<WorkSection />);
    expect(cards().map((c) => c.dataset.active)).toEqual(["true", "false", "false", "false", "false"]);
    expect(screen.getByTestId("slider-label")).toHaveTextContent(`${short(PROJECTS[0]!.title)} → 001`);
    expect(screen.getByTestId("slider-square")).toHaveAttribute("aria-hidden", "true");
  });

  test("Next / Previous and the arrow keys move the row; the label follows", async () => {
    const user = userEvent.setup();
    render(<WorkSection />);
    await user.click(screen.getByRole("button", { name: "Next project" }));
    expect(cards()[1]).toHaveAttribute("data-active", "true");
    expect(screen.getByTestId("slider-label")).toHaveTextContent(`${short(PROJECTS[1]!.title)} → 002`);
    fireEvent.keyDown(screen.getByTestId("work-slider"), { key: "ArrowRight" });
    expect(cards()[2]).toHaveAttribute("data-active", "true");
    await user.click(screen.getByRole("button", { name: "Previous project" }));
    expect(cards()[1]).toHaveAttribute("data-active", "true");
  });

  test("the label is announced politely when the project in focus changes", () => {
    render(<WorkSection />);
    expect(screen.getByTestId("slider-live")).toHaveAttribute("aria-live", "polite");
  });

  test("reduced motion: no wobble or jitter", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    render(<WorkSection />);
    expect(screen.getByTestId("work-slider")).toHaveAttribute("data-motion", "still");
  });
});

describe("the case study popover", () => {
  const open = async (i: number) => {
    const user = userEvent.setup();
    render(<WorkSection />);
    const button = screen.getByRole("button", { name: `Open case study: ${PROJECTS[i]!.title}` });
    await user.click(button);
    return { user, button };
  };

  test("each project opens a modal popover with what Arij did, focus on its heading", async () => {
    await open(0);
    const dialog = screen.getByRole("dialog", { name: PROJECTS[0]!.title });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(within(dialog).getByRole("heading", { level: 3 })).toHaveFocus();
    expect(within(dialog).getByText("What I did")).toBeInTheDocument();
    for (const t of [PROJECTS[0]!.blur, PROJECTS[0]!.explore, PROJECTS[0]!.focus]) {
      expect(within(dialog).getByText(t)).toBeInTheDocument();
    }
  });

  test("the others show a short Blur → Focus story", async () => {
    await open(3);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(PROJECTS[3]!.blur)).toBeInTheDocument();
    expect(within(dialog).queryByText("Explore")).toBeNull();
  });

  test("honest state: case study soon, no dead links, and a way to ask the assistant", async () => {
    const heard: string[] = [];
    const listen = (e: Event) => heard.push((e as CustomEvent<string>).detail);
    window.addEventListener(ASK_EVENT, listen);
    const { user } = await open(1);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Case study soon")).toBeInTheDocument();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    const ask = within(dialog).getByRole("button", { name: `Ask about this project: ${PROJECTS[1]!.title}` });
    expect(ask.className).toContain("min-h-11");
    await user.click(ask);
    window.removeEventListener(ASK_EVENT, listen);
    expect(heard).toEqual([`Tell me about Arij's work on ${PROJECTS[1]!.title}.`]);
  });

  test("Close or Escape shuts it and returns focus to the card", async () => {
    const { user, button } = await open(2);
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
    await user.click(button);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
  });
});
