import { render, screen } from "@testing-library/react";
import { PROJECTS, type Project } from "./projects";
import { WorkShot } from "./work-shot";

afterEach(() => vi.unstubAllGlobals());

/** matchMedia answering "hover: hover" and reduced motion separately */
function media({ hover, reduced }: { hover: boolean; reduced: boolean }) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("hover") ? hover : q.includes("reduce") ? reduced : false,
    addEventListener() {},
    removeEventListener() {},
  }));
}

const withShot = (p: Project): Project => ({ ...p, shot: { src: "/work/sample.jpg", alt: "Sample screen" } });

describe("no screenshot yet: an animated placeholder", () => {
  test("a black frame with a picture icon that comes into focus, decorative only", () => {
    render(<WorkShot project={{ ...PROJECTS[0]!, shot: undefined }} />);
    const ph = screen.getByTestId("shot-placeholder");
    expect(ph.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(ph.closest('[data-testid="work-preview"]')).toHaveClass("bg-black");
    expect(ph.querySelector("svg.shot-icon")).not.toBeNull();
    // No photo or skeleton stand-ins: just the icon
    expect(ph.querySelectorAll(".shot-skel")).toHaveLength(0);
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("with a screenshot", () => {
  test("the screenshot is an image described for screen readers, shown once", () => {
    render(<WorkShot project={withShot(PROJECTS[2])} />);
    expect(screen.getAllByRole("img", { name: "Sample screen" })).toHaveLength(1);
    expect(screen.queryByTestId("shot-placeholder")).toBeNull();
  });

  test("mouse devices: a focus lens (sharp copy inside a red square) on hover, decorative", () => {
    media({ hover: true, reduced: false });
    render(<WorkShot project={withShot(PROJECTS[2])} />);
    expect(screen.getByTestId("shot-lens")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("shot-lens")).toHaveAttribute("data-on", "true");
  });

  test("touch devices: no lens, the screenshot stays sharp", () => {
    media({ hover: false, reduced: false });
    render(<WorkShot project={withShot(PROJECTS[2])} />);
    expect(screen.getByTestId("shot-lens")).toHaveAttribute("data-on", "false");
  });

  test("reduced motion: no lens and no ripple, just the screenshot", () => {
    media({ hover: true, reduced: true });
    render(<WorkShot project={withShot(PROJECTS[0])} featured />);
    expect(screen.getByTestId("shot-lens")).toHaveAttribute("data-on", "false");
    expect(screen.queryByTestId("shot-ripple")).toBeNull();
  });

  test("featured cards: without WebGPU there's no ripple canvas, the lens takes over", () => {
    media({ hover: true, reduced: false });
    render(<WorkShot project={withShot(PROJECTS[0])} featured />);
    expect(screen.queryByTestId("shot-ripple")).toBeNull();
    expect(screen.getByTestId("shot-lens")).toHaveAttribute("data-on", "true");
  });
});

test("adding a screenshot is one line per project: every project accepts an optional shot", () => {
  const sample: Project = withShot(PROJECTS[0]);
  expect(sample.shot).toEqual({ src: "/work/sample.jpg", alt: "Sample screen" });
});

test("the #1 project carries the one accent square; others don't", () => {
  const { container, rerender } = render(<WorkShot project={PROJECTS[0]} featured top />);
  expect(container.querySelector(".bg-brand")).not.toBeNull();
  rerender(<WorkShot project={PROJECTS[1]} featured />);
  expect(container.querySelector(".bg-brand")).toBeNull();
});
