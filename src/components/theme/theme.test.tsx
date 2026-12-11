import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { THEME_SCRIPT, initialTheme, applyTheme } from "./theme";
import { ThemeToggle } from "./theme-toggle";

const root = () => document.documentElement;

beforeEach(() => {
  localStorage.clear();
  root().className = "dark";
  root().dataset.theme = "dark";
});
afterEach(() => vi.unstubAllGlobals());

describe("which theme a visitor starts in", () => {
  test("their saved choice wins", () => {
    expect(initialTheme("light", true)).toBe("light");
    expect(initialTheme("dark", false)).toBe("dark");
  });
  test("no saved choice: follow the system setting", () => {
    expect(initialTheme(null, true)).toBe("light"); // system prefers light
    expect(initialTheme(null, false)).toBe("dark"); // dark, or no preference: the site's own look
  });
  test("anything else saved is ignored", () => {
    expect(initialTheme("purple", true)).toBe("light");
  });
});

test("applying a theme sets the class, data attribute and colour scheme on <html>", () => {
  applyTheme("light");
  expect(root()).not.toHaveClass("dark");
  expect(root().dataset.theme).toBe("light");
  expect(root().style.colorScheme).toBe("light");
  applyTheme("dark");
  expect(root()).toHaveClass("dark");
  expect(root().dataset.theme).toBe("dark");
});

test("the no-flash script sets the theme before the page draws, from storage or the system", () => {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("light") }));
  new Function(THEME_SCRIPT)();
  expect(root().dataset.theme).toBe("light");
  localStorage.setItem("theme", "dark");
  new Function(THEME_SCRIPT)();
  expect(root().dataset.theme).toBe("dark");
});

describe("the toggle", () => {
  test("says what it will do, and switches the theme and remembers it", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const user = userEvent.setup();
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Switch to light theme" });
    await user.click(button);
    expect(root().dataset.theme).toBe("light");
    expect(localStorage.getItem("theme")).toBe("light");
    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toBeInTheDocument();
  });

  test("is a 44px target with a visible keyboard focus ring", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    render(<ThemeToggle />);
    const cls = screen.getByRole("button").className;
    expect(cls).toContain("size-11");
    expect(cls).toContain("focus-visible:outline-2");
  });

  test("follows the system while the visitor hasn't chosen", () => {
    let listener: ((e: { matches: boolean }) => void) | undefined;
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => (listener = cb),
      removeEventListener() {},
    }));
    render(<ThemeToggle />);
    act(() => listener?.({ matches: true })); // system switched to light
    expect(root().dataset.theme).toBe("light");
  });
});
