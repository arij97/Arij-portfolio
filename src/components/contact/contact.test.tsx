import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { CLOSING, EMAIL } from "./contact-data";
import { Contact } from "./contact";
import { SiteFooter } from "./site-footer";

afterEach(() => vi.unstubAllGlobals());

const section = () => screen.getByRole("region", { name: "Let's talk" });

describe("Let's talk", () => {
  test("the #contact section the nav links to, on the accent with black text", () => {
    render(<Contact />);
    expect(section()).toHaveAttribute("id", "contact");
    expect(section()).toHaveClass("bg-brand", "text-black", "sheet-rise");
  });

  test("the closing statement is the heading, read as one sentence", () => {
    render(<Contact />);
    const h = within(section()).getByRole("heading", { level: 2 });
    expect(h).toHaveTextContent(CLOSING);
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
    expect(screen.getByRole("status")).toHaveTextContent("Copied");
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
