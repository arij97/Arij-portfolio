import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { CLOSING, EMAIL, TALK } from "./contact-data";
import { Contact } from "./contact";
import { SiteFooter } from "./site-footer";

// jsdom has no canvas: the neuron background simply draws nothing
beforeEach(() => vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") && reduced, addEventListener() {}, removeEventListener() {} }));

const section = () => screen.getByRole("region", { name: "Let's talk" });

describe("Let's talk", () => {
  test("the #contact section the nav links to, on black, rising like a sheet, with a decorative neuron background", () => {
    render(<Contact />);
    expect(section()).toHaveAttribute("id", "contact");
    expect(section()).toHaveClass("bg-black", "text-white", "sheet-rise", "tone-fixed");
    expect(screen.getByTestId("contact-neurons")).toHaveAttribute("aria-hidden", "true");
  });

  test("the card's front: 'Let's talk.' as the heading, read as one phrase, and the closing line", () => {
    render(<Contact />);
    const h = within(section()).getByRole("heading", { level: 2, name: TALK });
    const words = h.querySelectorAll(".mask-word");
    expect(words.length).toBe(TALK.split(" ").length);
    expect(words[0]!.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(words[words.length - 1]).toHaveAttribute("data-last"); // gets the focus square
    expect(within(section()).getByText(CLOSING)).toBeInTheDocument();
    expect(section().querySelector(".contact-front")).toHaveClass("bg-white", "text-black"); // black on white: 19:1
  });

  test("email opens a new message, and is read whole even while it types itself out", () => {
    render(<Contact />);
    const link = screen.getByRole("link", { name: EMAIL });
    expect(link).toHaveAttribute("href", `mailto:${EMAIL}`);
    expect(link.querySelector("[data-typed]")).toHaveAttribute("aria-hidden", "true");
  });

  test("small labels decode into place, but are read as plain words", () => {
    render(<Contact />);
    for (const t of ["Let’s talk", "Email"]) {
      const sr = within(section()).getAllByText(t).find((el) => el.classList.contains("sr-only"));
      expect(sr).toBeDefined();
    }
    // Form labels still name their fields
    for (const t of ["Name", "Email", "Link", "Message"]) expect(screen.getByLabelText(t)).toBeInTheDocument();
  });

  test("reduced motion: the email and labels show in full straight away", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    render(<Contact />);
    expect(screen.getByRole("link", { name: EMAIL }).querySelector("[data-typed]")).toHaveTextContent(EMAIL);
  });

  test("LinkedIn and Behance underlines draw in (decorative)", () => {
    render(<Contact />);
    for (const name of [/LinkedIn/, /Behance/]) {
      expect(screen.getByRole("link", { name }).querySelector(".draw-line")).toHaveAttribute("aria-hidden", "true");
    }
  });

  test("Copy puts the address on the clipboard and says so to screen readers", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    render(<Contact />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy email address" }));
    });
    expect(writeText).toHaveBeenCalledWith(EMAIL);
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Copied");
    expect(screen.getByRole("button", { name: "Copy email address" })).toHaveTextContent("Copied ✓");
  });

  test("LinkedIn and Behance open in a new tab, and say so", () => {
    render(<Contact />);
    for (const name of [/LinkedIn/, /Behance/]) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
      expect(link).toHaveAccessibleName(expect.stringContaining("opens in a new tab"));
    }
  });

  test("no CV download until a public CV (without phone or age) is provided", () => {
    render(<Contact />);
    expect(screen.queryByRole("link", { name: /CV/ })).toBeNull();
  });

  test("the button flips the card to its back, takes focus there, and Back flips it again", async () => {
    render(<Contact />);
    const open = screen.getByRole("button", { name: /Start a conversation/ });
    const front = section().querySelector(".contact-front")!;
    const back = section().querySelector(".contact-back")!;
    expect(open).toHaveAttribute("aria-expanded", "false");
    expect(back).toHaveAttribute("inert");
    expect(front).not.toHaveAttribute("inert");
    fireEvent.click(open);
    expect(section().querySelector("[data-flip]")).toHaveAttribute("data-side", "back");
    expect(front).toHaveAttribute("inert");
    expect(back).not.toHaveAttribute("inert");
    await waitFor(() => expect(within(back as HTMLElement).getByRole("heading", { level: 3 })).toHaveFocus());
    fireEvent.click(screen.getByRole("button", { name: /Back/ }));
    expect(section().querySelector("[data-flip]")).toHaveAttribute("data-side", "front");
    await waitFor(() => expect(open).toHaveFocus());
  });

  test("with motion, a pause button stops the background; with reduced motion there's nothing to pause", () => {
    motion(false);
    const { unmount } = render(<Contact />);
    const pause = screen.getByRole("button", { name: /Pause motion/ });
    expect(pause).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(pause);
    expect(screen.getByRole("button", { name: /Play motion/ })).toHaveAttribute("aria-pressed", "true");
    unmount();
    motion(true);
    render(<Contact />);
    expect(screen.queryByRole("button", { name: /motion/ })).toBeNull();
  });

  test("the corner labels never give a location", () => {
    render(<Contact />);
    expect(section().querySelector(".contact-front")!.textContent).not.toMatch(/°|Tunis|N\s*\d/);
  });

  test("never shows the phone number", () => {
    render(<Contact />);
    expect(document.body.textContent).not.toMatch(/216|22-601|601-376/);
  });
});

describe("Let's talk form (added on the right): opens the visitor's own email app", () => {
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const submit = () => fireEvent.click(screen.getByRole("button", { name: /Start the conversation/ }));

  test("labelled fields, a consent checkbox and the button, on the card's white back so it passes AA", () => {
    render(<Contact />);
    // The card's white back: black text, dark underlines and grey placeholders all pass AA
    expect(screen.getByRole("form", { name: "Start a conversation" })).toHaveClass("bg-white", "text-black");
    for (const label of ["Name", "Email", "Link", "Message"]) expect(screen.getByLabelText(label)).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /opens my own email app/ })).toBeInTheDocument();
  });

  test("missing message or consent: errors are shown and announced, nothing opens", () => {
    const open = vi.fn();
    render(<Contact onOpenMail={open} />);
    submit();
    expect(open).not.toHaveBeenCalled();
    expect(screen.getByText("Tell me a little about what you need.")).toBeInTheDocument();
    expect(screen.getByText("Please tick this so you know your email app will open.")).toBeInTheDocument();
    expect(screen.getByLabelText("Message")).toHaveAttribute("aria-invalid", "true");
  });

  test("a bad email address is flagged", () => {
    const open = vi.fn();
    render(<Contact onOpenMail={open} />);
    fill("Email", "not-an-email");
    fill("Message", "Hello");
    fireEvent.click(screen.getByRole("checkbox"));
    submit();
    expect(open).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  test("valid: opens a pre-filled email to Arij, and nothing is sent anywhere else", () => {
    const open = vi.fn();
    render(<Contact onOpenMail={open} />);
    fill("Name", "Sam");
    fill("Email", "sam@example.com");
    fill("Link", "https://figma.com/file/x");
    fill("Message", "A blurry onboarding flow");
    fireEvent.click(screen.getByRole("checkbox"));
    submit();
    expect(open).toHaveBeenCalledTimes(1);
    const url = open.mock.calls[0][0] as string;
    expect(url.startsWith(`mailto:${EMAIL}?`)).toBe(true);
    const params = new URLSearchParams(url.split("?")[1]);
    expect(params.get("subject")).toBe("Let’s talk: from Sam");
    expect(params.get("body")).toContain("A blurry onboarding flow");
    expect(params.get("body")).toContain("https://figma.com/file/x");
    expect(params.get("body")).toContain("sam@example.com");
  });
});

describe("footer", () => {
  test("is the page footer, with the name as its big closing line, read once", () => {
    render(<SiteFooter />);
    const footer = screen.getByRole("contentinfo");
    const name = footer.querySelector(".footer-name")!;
    expect(within(name as HTMLElement).getByText("Arij Ben Hammadi")).toHaveClass("sr-only");
  });

  test("the moving name can be paused and played again", () => {
    render(<SiteFooter />);
    fireEvent.click(screen.getByRole("button", { name: "Pause name" }));
    fireEvent.click(screen.getByRole("button", { name: "Play name" }));
    expect(screen.getByRole("button", { name: "Pause name" })).toBeInTheDocument();
  });

  test("has copyright, email, LinkedIn and a way back to the top", () => {
    render(<SiteFooter />);
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByText(/© 2026 Arij Ben Hammadi/)).toBeInTheDocument();
    expect(within(footer).getByRole("link", { name: "Email" })).toHaveAttribute("href", `mailto:${EMAIL}`);
    const nav = within(footer).getByRole("navigation", { name: "Footer" });
    expect(within(nav).getByRole("link", { name: /LinkedIn/ })).toBeInTheDocument();
    expect(within(footer).getByRole("link", { name: "Back to top" })).toHaveAttribute("href", "#hero");
  });

  test("the name is light and tight, over a faint grid of tiles with LinkedIn, Behance and email as real links", () => {
    render(<SiteFooter />);
    const footer = screen.getByRole("contentinfo");
    expect(footer.querySelector(".footer-name")!.className).toContain("font-light");
    const grid = footer.querySelector(".footer-grid")!;
    const links = within(grid as HTMLElement).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("aria-label"))).toEqual([
      "LinkedIn (opens in a new tab)",
      "Behance (opens in a new tab)",
      `Email ${EMAIL}`,
    ]);
    expect(links[0]).toHaveAttribute("target", "_blank");
    expect(links[2]).toHaveAttribute("href", `mailto:${EMAIL}`);
    for (const a of links) expect(a.className).toContain("focus-visible:outline");
  });
});

test("the footer name is read once, as plain text: its moving letters are hidden from screen readers", () => {
  render(<SiteFooter />);
  const name = document.querySelector(".footer-name")!;
  for (const l of name.querySelectorAll("[data-letter]")) expect(l.closest("[aria-hidden='true']")).not.toBeNull();
  expect(within(name as HTMLElement).getAllByText("Arij Ben Hammadi")).toHaveLength(1);
});
