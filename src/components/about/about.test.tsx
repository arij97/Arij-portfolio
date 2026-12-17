import userEvent from "@testing-library/user-event";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { CARDS_DONE, CARDS_HINT, DONE, HIGHLIGHTS, HINT, INTRO, NODES, PHILOSOPHY, PORTRAIT, STATS } from "./about-data";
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

describe("how I think: connect the neurons", () => {
  const nodes = () => NODES.map((n) => screen.getByRole("button", { name: new RegExp(n.title) }));
  const note = () => document.getElementById("about-node-note")!;
  const status = () => within(section()).getAllByRole("status").find((s) => /connected/.test(s.textContent ?? ""))!;

  test("four neurons round a decorative core, none connected yet; a hint says how to play", () => {
    render(<About />);
    expect(nodes().map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "false", "false", "false"]);
    expect(nodes()[0]).toHaveAccessibleName("Human behavior, connect");
    expect(status()).toHaveTextContent("0 of 4 connected");
    expect(note()).toHaveAttribute("aria-live", "polite");
    expect(note()).toHaveTextContent(HINT);
    expect(screen.getByTestId("about-map").querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  test("connecting a neuron grows its link, fires a pulse, shows its note and counts it", async () => {
    const user = userEvent.setup();
    render(<About />);
    await user.click(nodes()[2]!);
    expect(nodes()[2]).toHaveAttribute("aria-pressed", "true");
    expect(nodes()[2]).toHaveAccessibleName("Design, connected");
    expect(note()).toHaveTextContent(NODES[2]!.text);
    expect(status()).toHaveTextContent("1 of 4 connected");
    const map = screen.getByTestId("about-map");
    expect(map.querySelectorAll('.about-link[data-linked="true"]')).toHaveLength(1);
    expect(map.querySelectorAll(".about-pulse")).toHaveLength(1);
  });

  test("hovering doesn't connect: it takes a choice", () => {
    render(<About />);
    fireEvent.mouseEnter(nodes()[1]!);
    expect(status()).toHaveTextContent("0 of 4 connected");
  });

  test("all four: the network completes, every link pulses, and Reset starts again", async () => {
    const user = userEvent.setup();
    render(<About />);
    for (const b of nodes()) await user.click(b);
    expect(status()).toHaveTextContent("4 of 4 connected");
    expect(screen.getByTestId("about-map")).toHaveAttribute("data-complete", "true");
    expect(screen.getByTestId("about-map").querySelectorAll(".about-pulse")).toHaveLength(4);
    expect(note()).toHaveTextContent(DONE);
    await user.click(within(note()).getByRole("button", { name: /Reset/ }));
    expect(status()).toHaveTextContent("0 of 4 connected");
    expect(nodes()[0]).toHaveFocus();
  });

  test("arrow keys move between the neurons, round the map; Enter connects", async () => {
    const user = userEvent.setup();
    render(<About />);
    fireEvent.keyDown(nodes()[0]!, { key: "ArrowLeft" });
    expect(nodes()[3]).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(nodes()[3]).toHaveAttribute("aria-pressed", "true");
  });

  test("each neuron is a 44px target with its visible title in its name", () => {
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

  test("a short intro with key phrases in bold", () => {
    render(<About />);
    expect(section().textContent).toContain(INTRO.replaceAll("**", ""));
    expect(within(section()).getByText("ClearCompany", { selector: "strong" })).toBeInTheDocument();
  });

  test("never the age or phone number", () => {
    render(<About />);
    expect(section().textContent).not.toMatch(/28[ -]?year|\+216|22-601/i);
  });
});

describe("career highlights: a small town", () => {
  const town = () => screen.getByRole("list", { name: "Career highlights" });
  const buildings = () => within(town()).getAllByRole("button");
  const note = () => document.getElementById("town-note")!;

  test("one building per company, in Arij's order; today's chosen", () => {
    render(<About />);
    expect(buildings().map((b) => b.textContent)).toEqual([
      "Vistaprint",
      "Cimpress",
      "Winderon",
      "Avidia",
      "EY Luxembourg",
      "EY Canada",
      "ClearCompany",
    ]);
    expect(buildings().at(-1)).toHaveAttribute("aria-pressed", "true");
    expect(note()).toHaveAttribute("aria-live", "polite");
    expect(note()).toHaveTextContent(HIGHLIGHTS.at(-1)!.line);
    for (const b of buildings()) expect(b.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  test("choosing a building shows its company, role, dates and line", async () => {
    const user = userEvent.setup();
    render(<About />);
    await user.click(buildings()[1]!);
    expect(buildings()[1]).toHaveAttribute("aria-pressed", "true");
    expect(note()).toHaveTextContent(`${HIGHLIGHTS[1]!.role} · ${HIGHLIGHTS[1]!.dates}`);
    expect(note()).toHaveTextContent(HIGHLIGHTS[1]!.line);
  });

  test("the arrow keys walk the street; Home and End jump to its ends", () => {
    render(<About />);
    fireEvent.keyDown(buildings().at(-1)!, { key: "ArrowLeft" });
    expect(buildings().at(-2)).toHaveFocus();
    fireEvent.keyDown(buildings().at(-2)!, { key: "Home" });
    expect(buildings()[0]).toHaveFocus();
    expect(buildings()[0]).toHaveAttribute("aria-pressed", "true");
  });

  test("no video, and nothing open shown as a date", () => {
    render(<About />);
    fireEvent.click(buildings()[3]!); // Avidia: no dates yet
    expect(document.querySelector("#about video")).toBeNull();
    expect(note().textContent).not.toMatch(/OPEN/);
  });
});

describe("the cards game: a hand of six, dealt face down", () => {
  const cards = () => within(screen.getByRole("list", { name: "In short" })).getAllByRole("listitem");
  const flips = () => within(screen.getByRole("list", { name: "In short" })).getAllByRole("button");
  const status = () => screen.getAllByRole("status").find((s) => /flipped/.test(s.textContent ?? ""))!;

  test("six cards face down, each a button that says how to flip it; a counter and a hint", () => {
    render(<About />);
    expect(cards()).toHaveLength(PHILOSOPHY.length + STATS.length);
    expect(flips().map((b) => b.getAttribute("aria-pressed"))).toEqual(Array(6).fill("false"));
    expect(flips()[0]).toHaveAccessibleName("Card 1, flip to reveal");
    expect(status()).toHaveTextContent("0 of 6 flipped");
    expect(screen.getByText(CARDS_HINT)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Let's play a card game?" })).toBeInTheDocument();
    expect(cards().map((c) => c.style.getPropertyValue("--i"))).toEqual(["0", "1", "2", "3", "4", "5"]);
  });

  test("flipping a card shows its face and names it by what it says", async () => {
    const user = userEvent.setup();
    render(<About />);
    await user.click(flips()[1]!);
    expect(flips()[1]).toHaveAttribute("aria-pressed", "true");
    expect(flips()[1]).toHaveAccessibleName(`${PHILOSOPHY[1]!.before} ${PHILOSOPHY[1]!.accent}`);
    expect(status()).toHaveTextContent("1 of 6 flipped");
  });

  test("the statement faces are black, pink (black text) and violet (white text), the same in both themes", () => {
    render(<About />);
    const faces = cards().slice(0, 3).map((c) => c.querySelector(".about-face-front")!);
    expect(faces[0]!.className).toContain("bg-black");
    for (const f of faces) expect(f.className).toContain("tone-fixed");
    expect(faces[1]!.className).toContain("bg-[#ff0045]");
    expect(faces[1]!.className).toContain("text-black");
    expect(faces[2]!.className).toContain("bg-[#4b0489]");
    expect(faces[2]!.className).toContain("text-white");
  });

  test("all six flipped: the closing line and Deal again, which turns them all face down", async () => {
    const user = userEvent.setup();
    render(<About />);
    for (const b of flips()) await user.click(b);
    expect(status()).toHaveTextContent("6 of 6 flipped");
    expect(screen.getByText(CARDS_DONE)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Deal again/ }));
    expect(status()).toHaveTextContent("0 of 6 flipped");
    expect(flips()[0]).toHaveFocus();
  });

  test("a flipped number card shows its real value", async () => {
    const user = userEvent.setup();
    render(<About />);
    await user.click(flips()[3]!);
    expect(flips()[3]).toHaveAccessibleName(`${STATS[0]!.value}${STATS[0]!.suffix} ${STATS[0]!.label}`);
  });
});
