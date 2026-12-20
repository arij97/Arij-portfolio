import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  expect(screen.getByTestId("hero-glasses")).toHaveAttribute(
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

test.each([
  ["smooth", false],
  ["auto", true],
])(
  "the cue is a button that goes to the sharp room (%s)",
  (behavior, reduced) => {
    vi.stubGlobal("matchMedia", () => ({
      matches: reduced,
      addEventListener() {},
      removeEventListener() {},
    }));
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    render(<Hero />);
    hero().getBoundingClientRect = () => ({ bottom: 4000 }) as DOMRect;
    const cue = screen.getByRole("button", { name: "Scroll to put them on" });
    expect(cue).toHaveClass("min-h-11");
    fireEvent.click(cue);
    expect(window.scrollTo).toHaveBeenCalledWith({
      top: window.scrollY + 4000 - window.innerHeight,
      behavior,
    });
  },
);
