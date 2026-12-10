import { render, screen, within } from "@testing-library/react";
import { BIO, PORTRAIT, STATS } from "./about-data";
import { About } from "./about";

afterEach(() => vi.unstubAllGlobals());

const section = () => screen.getByRole("region", { name: "About me" });

test("the #about section the nav links to", () => {
  render(<About />);
  expect(section()).toHaveAttribute("id", "about");
});

test("headline writes in letter by letter, read as one phrase, with the accent word in red", () => {
  render(<About />);
  const h = within(section()).getByRole("heading", { level: 2, name: "Design with clarity." });
  const letters = [...h.querySelectorAll(".rec-letter")];
  expect(letters.map((l) => l.textContent).join("")).toBe("Designwithclarity.");
  expect(letters[0].closest('[aria-hidden="true"]')).not.toBeNull();
  const accent = letters.filter((l) => l.classList.contains("text-brand")).map((l) => l.textContent).join("");
  expect(accent).toBe("clarity.");
});

test("the headline has the hero's focus square", () => {
  render(<About />);
  expect(screen.getByTestId("about-square")).toHaveAttribute("aria-hidden", "true");
});

describe("focus lens on the portrait", () => {
  test("a sharp, colour copy shows only inside a red square; both are decorative", () => {
    render(<About />);
    const lens = screen.getByTestId("about-photo-lens");
    expect(lens).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("about-photo-square")).toHaveAttribute("aria-hidden", "true");
    // Screen readers get the portrait once
    expect(screen.getAllByRole("img", { name: PORTRAIT.alt })).toHaveLength(1);
  });

  test("reduced motion: no lens, just the photo", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<About />);
    expect(screen.getByTestId("about-photo-lens")).toHaveAttribute("data-on", "false");
  });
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
