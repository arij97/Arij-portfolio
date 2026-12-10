import { render, screen } from "@testing-library/react";
import { PixelField } from "./pixel-field";

test("decorative: hidden from screen readers and never catches the pointer", () => {
  render(<PixelField className="absolute" />);
  const canvas = screen.getByTestId("pixel-field");
  expect(canvas.tagName).toBe("CANVAS");
  expect(canvas).toHaveAttribute("aria-hidden", "true");
  expect(canvas).toHaveClass("pointer-events-none", "absolute");
});
