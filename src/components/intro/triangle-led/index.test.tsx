import { render } from "@testing-library/react";
import Example from "./index";

// The real renderer needs WebGPU.
vi.mock("./renderer", () => ({
  createRenderer: () => ({ ready: Promise.resolve(), dispose: () => {} }),
}));

test("the canvas lets phones scroll the page vertically (review C1)", () => {
  const { container } = render(<Example />);
  const canvas = container.querySelector("canvas")!;
  expect(canvas).toHaveClass("touch-pan-y");
  expect(canvas).not.toHaveClass("touch-none");
});
