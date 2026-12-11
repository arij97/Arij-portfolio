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

describe("hover square", () => {
  const square = () => screen.getByTestId("hero-square");
  const headline = () => screen.getByRole("heading", { level: 2 });

  test("is decorative and hidden until a mouse is over the headline", () => {
    render(<Hero />);
    expect(square()).toHaveAttribute("aria-hidden", "true");
    expect(square()).toHaveAttribute("data-visible", "false");
  });

  test("shows while a mouse is over the headline, hides when it leaves", () => {
    render(<Hero />);
    fireEvent.pointerEnter(headline(), { pointerType: "mouse", clientX: 50, clientY: 20 });
    expect(square()).toHaveAttribute("data-visible", "true");
    fireEvent.pointerLeave(headline(), { pointerType: "mouse" });
    expect(square()).toHaveAttribute("data-visible", "false");
  });

  test("never shows for touch", () => {
    render(<Hero />);
    fireEvent.pointerEnter(headline(), { pointerType: "touch", clientX: 50, clientY: 20 });
    expect(square()).toHaveAttribute("data-visible", "false");
  });
});

describe("focus frame: words blur, the square stays sharp", () => {
  const headline = () => screen.getByRole("heading", { level: 2 });
  const lens = () => screen.getByTestId("hero-focus");

  test("headline is sharp until a mouse is over it", () => {
    render(<Hero />);
    expect(headline()).toHaveAttribute("data-blurred", "false");
  });

  test("mouse over: headline blurs and a sharp copy shows inside the square", () => {
    render(<Hero />);
    fireEvent.pointerEnter(headline(), { pointerType: "mouse", clientX: 50, clientY: 20 });
    expect(headline()).toHaveAttribute("data-blurred", "true");
    expect(lens()).toHaveAttribute("data-visible", "true");
    fireEvent.pointerLeave(headline(), { pointerType: "mouse" });
    expect(headline()).toHaveAttribute("data-blurred", "false");
    expect(lens()).toHaveAttribute("data-visible", "false");
  });

  test("the sharp copy is visual only, so screen readers hear the headline once", () => {
    render(<Hero />);
    expect(lens()).toHaveAttribute("aria-hidden", "true");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });

  test("touch never blurs the headline", () => {
    render(<Hero />);
    fireEvent.pointerEnter(headline(), { pointerType: "touch", clientX: 50, clientY: 20 });
    expect(headline()).toHaveAttribute("data-blurred", "false");
  });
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

test("headline is centred and big: up to 15rem on wide screens", () => {
  render(<Hero />);
  expect(screen.getByRole("heading", { level: 2 }).className).toContain("text-[clamp(4.25rem,17vw,15rem)]");
  expect(screen.getByRole("region", { name: "Hero" })).toHaveClass("items-center", "text-center");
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
