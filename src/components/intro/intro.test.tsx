import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { IntroMode } from "./intro-state";
import { Intro } from "./intro";

const skip = vi.fn();
const fail = vi.fn();
let mode: IntroMode | null = "play";

vi.mock("./intro-state", () => ({
  useIntroMode: () => ({ mode, skip, fail }),
}));

// The real scene needs WebGPU; tests use a stub with the same test id.
vi.mock("next/dynamic", () => ({
  default: () =>
    function SceneStub() {
      return <div data-testid="intro-scene" />;
    },
}));

beforeEach(() => {
  skip.mockClear();
  fail.mockClear();
  mode = "play";
});

test("name is a hidden heading and the tagline is readable on first render", () => {
  mode = null;
  render(<Intro />);
  // Name stays for screen readers and search, but isn't shown on screen
  expect(screen.getByRole("heading", { name: "Arij Ben Hammadi" })).toHaveClass("sr-only");
  expect(screen.getByLabelText("Designing with clarity")).toBeInTheDocument();
  expect(screen.queryByText("Senior UX Designer")).toBeNull();
});

test("skip button is focusable and calls skip", async () => {
  const user = userEvent.setup();
  render(<Intro />);
  await user.tab();
  expect(screen.getByRole("button", { name: "Skip intro" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(skip).toHaveBeenCalledTimes(1);
});

test("Esc skips", async () => {
  const user = userEvent.setup();
  render(<Intro />);
  await user.keyboard("{Escape}");
  expect(skip).toHaveBeenCalled();
});

test("click on the skip button calls skip once, not twice", async () => {
  const user = userEvent.setup();
  render(<Intro />);
  await user.click(screen.getByRole("button", { name: "Skip intro" }));
  expect(skip).toHaveBeenCalledTimes(1);
});

test("clicking the intro background skips", async () => {
  const user = userEvent.setup();
  render(<Intro />);
  await user.click(screen.getByTestId("intro-scene"));
  expect(skip).toHaveBeenCalledTimes(1);
});

test("no skip button in end mode", () => {
  mode = "end";
  render(<Intro />);
  expect(screen.queryByRole("button", { name: "Skip intro" })).toBeNull();
});

test("fallback mode shows the static triangle, not the scene", () => {
  mode = "fallback";
  render(<Intro />);
  expect(screen.getByTestId("intro-fallback")).toBeInTheDocument();
  expect(screen.queryByTestId("intro-scene")).toBeNull();
});

test("scroll hint is present", () => {
  render(<Intro />);
  expect(screen.getByText("Scroll")).toBeInTheDocument();
});
