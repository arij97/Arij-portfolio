import { render, screen, within } from "@testing-library/react";
import { BIO, PORTRAIT, STATS } from "./about-data";
import { About } from "./about";

afterEach(() => vi.unstubAllGlobals());

const section = () => screen.getByRole("region", { name: "About me" });

test("the #about section the nav links to", () => {
  render(<About />);
  expect(section()).toHaveAttribute("id", "about");
});

test("headline with one accent word", () => {
  render(<About />);
  const h = within(section()).getByRole("heading", { level: 2 });
  expect(h).toHaveTextContent("Design with clarity.");
  expect(within(h).getByText("clarity.")).toHaveClass("text-brand");
});

test("Arij's portrait, described for screen readers", () => {
  render(<About />);
  const img = within(section()).getByRole("img", { name: PORTRAIT.alt });
  expect(img.getAttribute("src")).toContain("arij-ben-hammadi");
});

test("the rotating stamp is decorative", () => {
  render(<About />);
  expect(screen.getByTestId("about-stamp")).toHaveAttribute("aria-hidden", "true");
});

test("bio from the CV, with key phrases in bold, and never the age or phone", () => {
  render(<About />);
  const text = section().textContent ?? "";
  for (const p of BIO) expect(text).toContain(p.replaceAll("**", ""));
  expect(within(section()).getByText("ClearCompany", { selector: "strong" })).toBeInTheDocument();
  expect(text).not.toMatch(/28[ -]?year|\+216|22-601/i);
});

test("counters show their real values with no JS (never stuck at 0)", () => {
  vi.stubGlobal("matchMedia", undefined);
  render(<About />);
  const list = screen.getByRole("list", { name: "In numbers" });
  expect(within(list).getAllByRole("listitem").map((li) => li.textContent)).toEqual(
    STATS.map((s) => `${s.value}${s.suffix}${s.label}`),
  );
});

test("reduced motion: counters are simply their final values", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  render(<About />);
  expect(screen.getByText("7+")).toBeInTheDocument();
});
