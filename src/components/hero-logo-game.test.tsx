import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HeroLogoGame } from "./hero-logo-game";
import { SurpriseDialog, GUESSES } from "./surprise-dialog";

/** jsdom has no WebGL, so the card never gets ready: mark it ready by hand, as the scene does */
function ready() {
  const host = screen.getByTestId("hero-room");
  act(() => {
    host.dataset.roomReady = "true";
  });
}

test("a real button over the logo says what it does, and a decorative agent beside it says so too", () => {
  render(<HeroLogoGame data-build-part="logos" />);
  ready();
  const btn = screen.getByRole("button", { name: /Open the surprise/ });
  expect(btn).toHaveAttribute("aria-haspopup", "dialog");
  expect(btn.className).toContain("focus-visible:outline");
  const agent = screen.getByTestId("card-agent");
  expect(agent).toHaveAttribute("aria-hidden", "true");
  expect(agent).toHaveTextContent("Click the logo to play");
  // a small person made only of squares: head, body, arms and legs
  const person = screen.getByTestId("card-agent-person");
  expect(person.querySelectorAll("rect").length).toBeGreaterThanOrEqual(6);
  expect(person.querySelector("path, circle")).toBeNull();
});

test("clicking the logo opens the surprise popover; Close returns focus to the logo", async () => {
  const user = userEvent.setup();
  render(<HeroLogoGame data-build-part="logos" />);
  ready();
  const btn = screen.getByRole("button", { name: /Open the surprise/ });
  await user.click(btn);
  const dialog = screen.getByRole("dialog", { name: "A new project is on its way" });
  expect(dialog).toHaveAttribute("aria-modal", "true");
  expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
  await user.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(btn).toHaveFocus();
});

test("Escape shuts it too", async () => {
  const user = userEvent.setup();
  render(<HeroLogoGame data-build-part="logos" />);
  ready();
  await user.click(screen.getByRole("button", { name: /Open the surprise/ }));
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
});

beforeEach(() => window.localStorage.clear());

describe("the guess", () => {
  const pick = (name: string) => screen.getByRole("button", { name });

  test("three guesses as real pressable buttons; Submit with none picked says so in words and puts focus back on the choices", async () => {
    const user = userEvent.setup();
    render(<SurpriseDialog onClose={() => {}} />);
    const group = screen.getByRole("group", { name: "Your guess" });
    for (const g of GUESSES) expect(within(group).getByRole("button", { name: g })).toHaveAttribute("aria-pressed", "false");
    await user.click(screen.getByRole("button", { name: "Submit my guess" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Pick one of the guesses first.");
    expect(within(group).getAllByRole("button")[0]).toHaveFocus();
  });

  test("a preset guess: Submit turns the popover into a confirmation that says what was guessed, and that nothing was sent", async () => {
    const user = userEvent.setup();
    render(<SurpriseDialog onClose={() => {}} />);
    await user.click(pick("Kids"));
    expect(pick("Kids")).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByLabelText("What do you think it is?")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Submit my guess" }));
    expect(screen.getByRole("heading", { level: 2, name: "Nice guess" })).toHaveFocus();
    expect(screen.getByText("Guess locked in")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("You guessed: Kids");
    expect(screen.getByText(/nothing was sent/i)).toBeInTheDocument();
  });

  test("Something else asks you to write it: an empty submit explains and focuses the box, then a written one goes through", async () => {
    const user = userEvent.setup();
    render(<SurpriseDialog onClose={() => {}} />);
    await user.click(pick("Something else"));
    const box = screen.getByLabelText("What do you think it is?");
    await user.click(screen.getByRole("button", { name: "Submit my guess" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Write your guess in the box, then submit.");
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(box).toHaveFocus();
    await user.type(box, "A game for sleep");
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Submit my guess" }));
    expect(screen.getByRole("status")).toHaveTextContent("You guessed: Something else: “A game for sleep”");
  });

  test("the box holds at most 60 characters and counts them", async () => {
    const user = userEvent.setup();
    render(<SurpriseDialog onClose={() => {}} />);
    await user.click(pick("Something else"));
    const box = screen.getByLabelText("What do you think it is?");
    expect(box).toHaveAttribute("maxlength", "60");
    await user.type(box, "abc");
    expect(screen.getByText("3 / 60")).toBeInTheDocument();
  });

  test("the guess is remembered on this device: reopening shows it, and Change my guess starts again", async () => {
    const user = userEvent.setup();
    const first = render(<SurpriseDialog onClose={() => {}} />);
    await user.click(pick("Neuroscience"));
    await user.click(screen.getByRole("button", { name: "Submit my guess" }));
    first.unmount();
    render(<SurpriseDialog onClose={() => {}} />);
    expect(screen.getByRole("status")).toHaveTextContent("You guessed: Neuroscience");
    await user.click(screen.getByRole("button", { name: "Change my guess" }));
    expect(screen.getByRole("heading", { level: 2, name: "A new project is on its way" })).toHaveFocus();
    expect(pick("Neuroscience")).toHaveAttribute("aria-pressed", "true"); // their old choice is still picked
  });

  test("storage being off doesn't break it", async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    render(<SurpriseDialog onClose={() => {}} />);
    await user.click(pick("Kids"));
    await user.click(screen.getByRole("button", { name: "Submit my guess" }));
    expect(screen.getByRole("status")).toHaveTextContent("You guessed: Kids");
    vi.restoreAllMocks();
  });

  test("Tab stays inside the popover", async () => {
    const user = userEvent.setup();
    render(<SurpriseDialog onClose={() => {}} />);
    for (let i = 0; i < 8; i++) await user.tab();
    expect(screen.getByTestId("surprise-dialog").contains(document.activeElement)).toBe(true);
  });

  test("a click outside shuts it", () => {
    const onClose = vi.fn();
    render(<SurpriseDialog onClose={onClose} />);
    fireEvent.pointerDown(screen.getByTestId("surprise-dialog").parentElement!);
    expect(onClose).toHaveBeenCalled();
  });
});
