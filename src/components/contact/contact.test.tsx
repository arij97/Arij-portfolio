import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { CLOSING, EMAIL } from "./contact-data";
import { Contact } from "./contact";
import { SiteFooter } from "./site-footer";

afterEach(() => vi.unstubAllGlobals());

const section = () => screen.getByRole("region", { name: "Let's talk" });

describe("Let's talk", () => {
  test("the #contact section the nav links to, on the accent with black text, rising like a sheet", () => {
    render(<Contact />);
    expect(section()).toHaveAttribute("id", "contact");
    expect(section()).toHaveClass("bg-brand", "text-black", "sheet-rise");
  });

  test("the closing statement is the heading, read as one sentence", () => {
    render(<Contact />);
    const h = within(section()).getByRole("heading", { level: 2, name: CLOSING });
    expect(h.querySelectorAll(".focus-word").length).toBe(CLOSING.split(" ").length);
    expect(h.querySelector(".focus-word")!.parentElement).toHaveAttribute("aria-hidden", "true");
  });

  test("email opens a new message", () => {
    render(<Contact />);
    expect(screen.getByRole("link", { name: EMAIL })).toHaveAttribute("href", `mailto:${EMAIL}`);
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

  test("never shows the phone number", () => {
    render(<Contact />);
    expect(document.body.textContent).not.toMatch(/216|22-601|601-376/);
  });
});

describe("Let's talk form (added on the right): opens the visitor's own email app", () => {
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const submit = () => fireEvent.click(screen.getByRole("button", { name: /Start the conversation/ }));

  test("labelled fields, a consent checkbox and the button, on a black card so it passes AA", () => {
    render(<Contact />);
    // A black card on the red: placeholders and underlines on red would fail AA (3.2:1 and 2.6:1)
    expect(screen.getByRole("form", { name: "Start a conversation" })).toHaveClass("bg-neutral-950", "text-white");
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
  test("is the page footer, with the name as its big closing line", () => {
    render(<SiteFooter />);
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByText("Arij Ben Hammadi")).toHaveClass("footer-name");
  });

  test("has copyright, email, LinkedIn and a way back to the top", () => {
    render(<SiteFooter />);
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByText(/© 2026 Arij Ben Hammadi/)).toBeInTheDocument();
    expect(within(footer).getByRole("link", { name: "Email" })).toHaveAttribute("href", `mailto:${EMAIL}`);
    expect(within(footer).getByRole("link", { name: /LinkedIn/ })).toBeInTheDocument();
    expect(within(footer).getByRole("link", { name: "Back to top" })).toHaveAttribute("href", "#hero");
  });
});
