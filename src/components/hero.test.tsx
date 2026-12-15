import { fireEvent, render, screen, within } from "@testing-library/react";
import { Hero } from "./hero";

// jsdom has no PointerEvent; this keeps pointerType on the event.
class PointerEventShim extends MouseEvent {
  pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerType = init.pointerType ?? "mouse";
  }
}
beforeAll(() => {
  (window as unknown as { PointerEvent: typeof PointerEventShim }).PointerEvent = PointerEventShim;
});

test("headline is the hero heading, read as one phrase", () => {
  render(<Hero />);
  expect(screen.getByRole("heading", { level: 2, name: "From blur to focus." })).toBeInTheDocument();
});

test("intro uses Arij's own copy", () => {
  render(<Hero />);
  expect(screen.getByText("I turn blurred ideas into clear, working experiences.")).toBeInTheDocument();
  expect(
    screen.getByText(
      "I’m a Design Engineer bridging design, code, and AI to turn complexity into clarity. From the first pixel to the final build, I make things happen.",
    ),
  ).toBeInTheDocument();
});

test("facts line is a list", () => {
  render(<Hero />);
  const facts = screen.getByRole("list", { name: "At a glance" });
  expect(within(facts).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
    "Design Engineer · ClearCompany",
    "Design systems · AI · Accessibility",
    "FR · EN · AR",
  ]);
});

describe("the movable focus square", () => {
  const headline = () => screen.getByRole("heading", { level: 2 });
  const square = () => screen.getByRole("button", { name: /Focus square/ });
  const lens = () => screen.getByTestId("hero-focus");

  test("starts on \"FO\" with the headline fully sharp", () => {
    render(<Hero />);
    expect(headline()).toHaveAttribute("data-blurred", "false");
    expect(lens()).toHaveAttribute("data-visible", "false");
    expect(square()).toHaveAttribute("data-moved", "false");
  });

  test("two squares: a thin frame and a small filled handle, both decorative", () => {
    render(<Hero />);
    expect(screen.getByTestId("hero-frame")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("hero-handle")).toHaveAttribute("aria-hidden", "true");
  });

  test("a visible line under the headline says what it does, and is read with the control", () => {
    render(<Hero />);
    expect(screen.queryByRole("tooltip", { hidden: true })).toBeNull();
    const hint = screen.getByText("Move the square to blur or focus");
    expect(square()).toHaveAttribute("aria-describedby", hint.closest("p")!.id);
  });

  test("dragging moves it: the words outside blur, a sharp copy shows inside", () => {
    render(<Hero />);
    fireEvent.pointerDown(square(), { pointerType: "mouse", clientX: 100, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(square(), { pointerType: "mouse", clientX: 160, clientY: 80, pointerId: 1 });
    fireEvent.pointerUp(square(), { pointerType: "mouse", clientX: 160, clientY: 80, pointerId: 1 });
    expect(square()).toHaveAttribute("data-moved", "true");
    expect(headline()).toHaveAttribute("data-blurred", "true");
    expect(lens()).toHaveAttribute("data-visible", "true");
  });

  test("keyboard: arrow keys move it, Escape puts it back on \"FO\"", () => {
    render(<Hero />);
    fireEvent.keyDown(square(), { key: "ArrowLeft" });
    expect(headline()).toHaveAttribute("data-blurred", "true");
    fireEvent.keyDown(square(), { key: "Escape" });
    expect(headline()).toHaveAttribute("data-blurred", "false");
    expect(square()).toHaveAttribute("data-moved", "false");
  });

  test("it's a real control with a visible focus ring and a 44px target", () => {
    render(<Hero />);
    expect(square().className).toContain("focus-visible:outline");
    expect(square().className).toContain("min-h-11");
  });

  test("the sharp copy is visual only, so screen readers hear the headline once", () => {
    render(<Hero />);
    expect(lens()).toHaveAttribute("aria-hidden", "true");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });
});

test("nothing moves the square on its own: no agents, no pause button, no selection frame", () => {
  render(<Hero />);
  expect(screen.queryByTestId("hero-agents")).toBeNull();
  expect(screen.queryByRole("button", { name: "Pause agents" })).toBeNull();
  expect(screen.queryByTestId("hero-selection")).toBeNull();
});

describe("accent shadow drop, on the right", () => {
  test("replaces the pixel field: a soft #f0251d drop, decorative only", () => {
    render(<Hero />);
    expect(screen.queryByTestId("pixel-field")).toBeNull();
    const drop = screen.getByTestId("hero-drop");
    expect(drop).toHaveAttribute("aria-hidden", "true");
    expect(drop).toHaveClass("hero-drop", "pointer-events-none");
  });

  test("the headline stays simple: no shadow copy of the text", () => {
    render(<Hero />);
    expect(screen.queryByTestId("hero-shadow")).toBeNull();
    expect(screen.getByTestId("hero-drop").textContent).toBe("");
  });
});

test("text on the left (headline up to 12rem, a little smaller beside the keychain), the keychain on the right, no cards", () => {
  render(<Hero />);
  expect(screen.getByRole("heading", { level: 2 }).className).toContain("text-[clamp(4.25rem,13vw,12rem)]");
  expect(screen.getByRole("heading", { level: 2 }).className).toContain("lg:text-[clamp(4.25rem,8.6vw,10.5rem)]");
  expect(screen.getByRole("group", { name: "Keychain" })).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Hero" })).toHaveClass("items-start", "text-left");
  expect(screen.queryByRole("tablist")).toBeNull(); // the capability cards live in Skills
  expect(screen.getByRole("list", { name: "At a glance" })).toHaveClass("justify-start");
});

test("the focus square frames \"FO\" of focus, and the headline still reads as one phrase", () => {
  render(<Hero />);
  const h2 = screen.getByRole("heading", { level: 2, name: "From blur to focus." });
  expect(h2.querySelector(".hero-fo")).toHaveTextContent(/^fo$/);
});

test("the page's h1 (Arij's name) lives in the hero, so it's there after the intro is gone", () => {
  render(<Hero />);
  const h1 = screen.getByRole("heading", { level: 1, name: "Arij Ben Hammadi" });
  expect(h1).toHaveClass("sr-only");
});
