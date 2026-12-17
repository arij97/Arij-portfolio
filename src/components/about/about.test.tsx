import userEvent from "@testing-library/user-event";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { HIGHLIGHTS, INTRO, NODES, PHILOSOPHY, PORTRAIT, STATS } from "./about-data";
import { About } from "./about";

afterEach(() => vi.unstubAllGlobals());

const section = () => screen.getByRole("region", { name: "About me" });

test("the #about section the nav links to", () => {
  render(<About />);
  expect(section()).toHaveAttribute("id", "about");
});

describe("the hero line", () => {
  test("read once as one phrase; the words come into focus one by one, 'think.' in red", () => {
    render(<About />);
    const h = within(section()).getByRole("heading", { level: 2, name: "I design for the way people think." });
    const words = [...h.querySelectorAll<HTMLElement>(".about-word")];
    expect(words.map((w) => w.textContent)).toEqual(["I", "design", "for", "the", "way", "people", "think."]);
    expect(words[0]!.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(words.map((w) => w.style.getPropertyValue("--i"))).toEqual(["0", "1", "2", "3", "4", "5", "6"]);
    expect(words.filter((w) => w.classList.contains("text-brand")).map((w) => w.textContent)).toEqual(["think."]);
  });
});

describe("the mind map", () => {
  const nodes = () => NODES.map((n) => screen.getByRole("button", { name: new RegExp(n.title) }));
  const note = () => document.getElementById("about-node-note")!;

  test("four nodes around a decorative core; the first starts chosen with its note", () => {
    render(<About />);
    expect(nodes().map((b) => b.getAttribute("aria-pressed"))).toEqual(["true", "false", "false", "false"]);
    expect(note()).toHaveAttribute("aria-live", "polite");
    expect(note()).toHaveTextContent(NODES[0]!.text);
    expect(screen.getByTestId("about-map").querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  test("choosing a node shows its note and sends a pulse along its link", async () => {
    const user = userEvent.setup();
    render(<About />);
    await user.click(nodes()[2]!);
    expect(nodes()[2]).toHaveAttribute("aria-pressed", "true");
    expect(note()).toHaveTextContent(NODES[2]!.text);
    expect(screen.getByTestId("about-map").querySelectorAll(".about-pulse")).toHaveLength(1);
  });

  test("hovering a node chooses it too", () => {
    render(<About />);
    fireEvent.mouseEnter(nodes()[1]!);
    expect(note()).toHaveTextContent(NODES[1]!.text);
  });

  test("arrow keys move between the nodes, round the map", () => {
    render(<About />);
    fireEvent.keyDown(nodes()[0]!, { key: "ArrowRight" });
    expect(nodes()[1]).toHaveFocus();
    expect(nodes()[1]).toHaveAttribute("aria-pressed", "true");
    fireEvent.keyDown(nodes()[1]!, { key: "ArrowLeft" });
    fireEvent.keyDown(nodes()[0]!, { key: "ArrowLeft" });
    expect(nodes()[3]).toHaveFocus();
  });

  test("each node is a 44px target with its visible title in its name", () => {
    render(<About />);
    for (const [i, b] of nodes().entries()) {
      expect(b.className).toContain("min-h-11");
      expect(b).toHaveAccessibleName(new RegExp(NODES[i]!.title));
    }
  });
});

describe("about me", () => {
  test("the portrait, described once for screen readers, with the focus lens and stamp decorative", () => {
    render(<About />);
    const img = within(section()).getByRole("img", { name: PORTRAIT.alt });
    expect(img.getAttribute("src")).toContain("arij-ben-hammadi");
    expect(screen.getAllByRole("img", { name: PORTRAIT.alt })).toHaveLength(1);
    expect(screen.getByTestId("about-photo-lens")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("about-stamp")).toHaveAttribute("aria-hidden", "true");
  });

  test("reduced motion: no lens, just the photo", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<About />);
    expect(screen.getByTestId("about-photo-lens")).toHaveAttribute("data-on", "false");
  });

  test("a short intro with key phrases in bold, and career highlights in order", () => {
    render(<About />);
    expect(section().textContent).toContain(INTRO.replaceAll("**", ""));
    expect(within(section()).getByText("ClearCompany", { selector: "strong" })).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Career highlights" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(HIGHLIGHTS.length);
    expect(list.textContent).toContain("Cimpress");
  });

  test("never the age or phone number", () => {
    render(<About />);
    expect(section().textContent).not.toMatch(/28[ -]?year|\+216|22-601/i);
  });
});

describe("the cards: one wave of six", () => {
  const cards = () => within(screen.getByRole("list", { name: "In short" })).getAllByRole("listitem");

  test("the three statements first, then three numbers, each knowing its place in the wave", () => {
    render(<About />);
    expect(cards()).toHaveLength(PHILOSOPHY.length + STATS.length);
    expect(cards().slice(0, 3).map((c) => c.textContent?.replace(/^\d+/, ""))).toEqual(
      PHILOSOPHY.map((p) => `${p.before} ${p.accent}`),
    );
    expect(cards().map((c) => c.style.getPropertyValue("--i"))).toEqual(["0", "1", "2", "3", "4", "5"]);
  });

  test("the statement cards are black, pink (black text) and violet (white text)", () => {
    render(<About />);
    const [a, b, c] = cards();
    expect(a!.className).toContain("bg-black");
    for (const card of [a, b, c]) expect(card!.className).toContain("tone-fixed"); // the same in both themes
    expect(b!.className).toContain("bg-[#ff0045]");
    expect(b!.className).toContain("text-black");
    expect(c!.className).toContain("bg-[#4b0489]");
    expect(c!.className).toContain("text-white");
  });

  test("numbers show their real values with no JS (never stuck at 0)", () => {
    vi.stubGlobal("matchMedia", undefined);
    render(<About />);
    expect(cards().slice(3).map((c) => c.textContent?.replace(/^\d{2}/, ""))).toEqual(
      STATS.map((s) => `${s.value}${s.suffix}${s.label}`),
    );
  });
});
