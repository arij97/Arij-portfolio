import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PROJECTS } from "./projects";
import { WorkSection } from "./work-section";

/**
 * Every real project now has its own case page, so the popup (kept for the next project that is
 * still waiting for one) is tested with a stand-in project that has none.
 */
vi.mock("./projects", async (orig) => {
  const m = await orig<typeof import("./projects")>();
  const standIn = { ...m.PROJECTS[0]!, title: "Stand-in · Project without a page", page: undefined, shot: undefined, weight: "compact" as const };
  return { ...m, PROJECTS: [...m.PROJECTS, standIn] };
});

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, prefetch: vi.fn() }) }));
beforeEach(() => push.mockClear());

const LAST = PROJECTS.length - 1;

describe("the case study popover", () => {
  const open = async (i: number) => {
    const user = userEvent.setup();
    render(<WorkSection startOpen />);
    const button = screen.getByRole("button", { name: `View case: ${PROJECTS[i]!.title}` });
    await user.click(button);
    return { user, button };
  };

  test("each project opens a modal popover with what Arij did, focus on its heading", async () => {
    await open(LAST);
    const dialog = screen.getByRole("dialog", { name: PROJECTS[LAST]!.title });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(within(dialog).getByRole("heading", { level: 3 })).toHaveFocus();
    expect(within(dialog).getByText("What I did")).toBeInTheDocument();
    for (const t of [PROJECTS[LAST]!.blur, PROJECTS[LAST]!.focus]) {
      expect(within(dialog).getByText(t)).toBeInTheDocument();
    }
  });

  test("the others show a short Blur → Focus story", async () => {
    await open(LAST);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(PROJECTS[LAST]!.blur)).toBeInTheDocument();
    expect(within(dialog).queryByText("Explore")).toBeNull();
  });

  test("honest state: case study soon, no dead links or buttons", async () => {
    await open(LAST);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Case study soon")).toBeInTheDocument();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(within(dialog).getAllByRole("button")).toHaveLength(1); // Close
  });

  test("Close or Escape shuts it and returns focus to the card", async () => {
    const { user, button } = await open(LAST);
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
    await user.click(button);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
  });
});


test("a project without a page still opens the popup, and never navigates", async () => {
  const user = userEvent.setup();
  render(<WorkSection startOpen />);
  await user.click(screen.getByRole("button", { name: `View case: ${PROJECTS[LAST]!.title}` }));
  expect(screen.getByRole("dialog", { name: PROJECTS[LAST]!.title })).toBeInTheDocument();
  expect(push).not.toHaveBeenCalled();
});
