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
  // Readable as one phrase by screen readers (review I3): real text, no aria-label on a <p>
  expect(screen.getByText("Designing with clarity")).toBeInTheDocument();
  expect(document.querySelector("p[aria-label]")).toBeNull();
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

test("after skipping, keyboard focus moves to the intro, not back to the top (review I4)", async () => {
  const user = userEvent.setup();
  render(<Intro />);
  await user.tab();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("region", { name: "Introduction" })).toHaveFocus();
});

test("the 3D scene unmounts once it has handed off, and comes back on scroll up (review I2)", async () => {
  const setScroll = (y: number) =>
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  setScroll(10_000);
  render(<Intro />);
  expect(screen.queryByTestId("intro-scene")).toBeNull();
  setScroll(0);
  window.dispatchEvent(new Event("scroll"));
  expect(await screen.findByTestId("intro-scene")).toBeInTheDocument();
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
