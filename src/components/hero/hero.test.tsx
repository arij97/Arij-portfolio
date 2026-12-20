import { render, screen, waitFor } from "@testing-library/react";
import { Hero } from "./hero";
import { COPY, SENTENCE, SHOTS } from "./hero-data";

// jsdom has no WebGL: the hero falls back to its still version and says so in the console
beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const hero = () => screen.getByRole("region", { name: "Hero" });

test("Arij's name is the page's h1, and her own words are real text from the start", () => {
  render(<Hero />);
  expect(
    screen.getByRole("heading", { level: 1, name: "Arij Ben Hammadi" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { level: 2, name: "From blur to focus." }),
  ).toBeInTheDocument();
  expect(document.querySelectorAll(".hero-letter")).toHaveLength(16);
  expect(screen.getByText(SENTENCE)).toBeInTheDocument();
  expect(screen.getByText(COPY)).toBeInTheDocument();
});

test("the room is decorative, in fixed colours, and only shows published case studies", () => {
  render(<Hero />);
  expect(hero()).toHaveClass("tone-fixed");
  expect(screen.getByTestId("hero-room")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  expect(SHOTS.map((s) => s.src.split("/")[2])).toEqual([
    "winderon",
    "cortex",
    "ai-re",
    "ta",
    "avidia",
  ]);
});

test("without WebGL: the still version, and the binder clips are still told to get ready", async () => {
  const ready = vi.fn();
  window.addEventListener("hero-written", ready, { once: true });
  render(<Hero />);
  await waitFor(() => expect(hero()).toHaveAttribute("data-still"), {
    timeout: 5000,
  });
  expect(ready).toHaveBeenCalledTimes(1);
});

test("no glasses: no cue to put them on, no scroll-pinned height, nothing that follows the pointer", () => {
  render(<Hero />);
  expect(screen.queryByRole("button", { name: /put them on/i })).toBeNull();
  expect(screen.queryByText(/Scroll to put them on/)).toBeNull();
  expect(screen.queryByTestId("hero-glasses")).toBeNull();
  expect(hero().className).not.toMatch(/h-\[|420svh/);
});
