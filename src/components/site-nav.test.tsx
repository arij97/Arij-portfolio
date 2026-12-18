import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PROJECTS } from "./work/projects";
import { CV_HREF, NAV_ITEMS, SiteNav } from "./site-nav";

const EXPECTED = [
  ["Work", "#work"],
  ["The path", "#path"],
  ["About me", "#about"],
  ["Approach", "#approach"],
  ["How I build", "#build"],
  ["Let's talk", "#contact"],
] as const;

const panel = () => document.getElementById("nav-panel")!;

test("six items, in order, with anchors and no numbers", () => {
  expect(NAV_ITEMS.map((i) => [i.label, i.href])).toEqual(EXPECTED);
  expect(NAV_ITEMS.some((i) => "index" in i)).toBe(false);
});

test("one white glass bar: the home mark, Work, the section links, the theme toggle and Let's talk", () => {
  render(<SiteNav visible />);
  const bar = screen.getByTestId("nav-bar");
  expect(bar.className).toContain("nav-glass");
  expect(within(bar).getByRole("link", { name: "Arij Ben Hammadi, home" })).toHaveAttribute("href", "/");
  const nav = screen.getByRole("navigation", { name: "Main" });
  expect(within(nav).getByRole("button", { name: "Work" })).toBeInTheDocument();
  expect(within(nav).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
    "#path",
    "#about",
    "#approach",
    "#build",
    CV_HREF,
  ]);
  expect(screen.getByRole("button", { name: /Switch to (light|dark) theme/ })).toBeInTheDocument();
});

test("Let's talk is the one pink button, with black text", () => {
  render(<SiteNav visible />);
  const talk = screen.getAllByRole("link", { name: "Let's talk" })[0]!;
  expect(talk).toHaveAttribute("href", "#contact");
  expect(talk.className).toContain("bg-[#ff0045]");
  expect(talk.className).toContain("text-black");
});

test("hidden until the intro hands over: inert and out of the accessibility tree", () => {
  const { container } = render(<SiteNav visible={false} />);
  expect(container.firstElementChild).toHaveAttribute("inert");
  expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
});

describe("Work opens the bar into a panel of the projects", () => {
  test("closed at first: the panel takes no focus", () => {
    render(<SiteNav visible />);
    expect(screen.getByRole("button", { name: "Work" })).toHaveAttribute("aria-expanded", "false");
    expect(panel()).toHaveAttribute("data-open", "false");
    expect(panel()).toHaveAttribute("inert");
  });

  test("clicking Work shows the five projects, each jumping to its sheet, then All work", async () => {
    const user = userEvent.setup();
    render(<SiteNav visible />);
    await user.click(screen.getByRole("button", { name: "Work" }));
    expect(screen.getByRole("button", { name: "Work" })).toHaveAttribute("aria-expanded", "true");
    expect(panel()).toHaveAttribute("data-open", "true");
    const tiles = within(screen.getByRole("navigation", { name: "Work" })).getAllByRole("link");
    expect(tiles.map((a) => a.getAttribute("href"))).toEqual([
      ...PROJECTS.map((_, i) => `#work-${i + 1}`),
      "#work",
    ]);
    expect(tiles[0]).toHaveTextContent(PROJECTS[0]!.title);
  });

  test("Esc closes it and puts focus back on Work", async () => {
    const user = userEvent.setup();
    render(<SiteNav visible />);
    const work = screen.getByRole("button", { name: "Work" });
    await user.click(work);
    await user.keyboard("{Escape}");
    expect(work).toHaveAttribute("aria-expanded", "false");
    expect(work).toHaveFocus();
  });

  test("choosing a project closes it", async () => {
    const user = userEvent.setup();
    render(<SiteNav visible />);
    await user.click(screen.getByRole("button", { name: "Work" }));
    await user.click(within(screen.getByRole("navigation", { name: "Work" })).getAllByRole("link")[1]!);
    expect(panel()).toHaveAttribute("data-open", "false");
  });

  test("a click outside the bar closes it", async () => {
    const user = userEvent.setup();
    render(
      <>
        <SiteNav visible />
        <p>outside</p>
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Work" }));
    await user.click(screen.getByText("outside"));
    expect(panel()).toHaveAttribute("data-open", "false");
  });
});

describe("on phones, Menu opens the bar into every link", () => {
  test("Menu shows all six links, then the CV; choosing one closes it", async () => {
    const user = userEvent.setup();
    render(<SiteNav visible />);
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const menu = screen.getByRole("navigation", { name: "Menu" });
    expect(within(menu).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([...EXPECTED.map((e) => e[1]), CV_HREF]);
    await user.click(within(menu).getByRole("link", { name: "Approach" }));
    expect(panel()).toHaveAttribute("data-open", "false");
  });
});

describe("readable and easy to hit", () => {
  test("bar links are white on near-black, at least 14px, with 44px targets", () => {
    render(<SiteNav visible />);
    const targets = [
      ...within(screen.getByRole("navigation", { name: "Main" })).getAllByRole("link"),
      screen.getByRole("button", { name: "Work" }),
      screen.getByRole("button", { name: "Menu" }),
    ];
    for (const el of targets) {
      expect(el.className).toContain("min-h-11");
      expect(el.className).toContain("text-sm");
      expect(el.className).toContain("text-[var(--nav-ink-soft)]"); // the bar's ink, ≥ 7:1 on either glass
    }
  });

  test("link text is read once, straight from the visible label", () => {
    render(<SiteNav visible />);
    const link = within(screen.getByRole("navigation", { name: "Main" })).getAllByRole("link")[0]!;
    expect(link).not.toHaveAttribute("aria-label");
    expect(link).toHaveAccessibleName("The path");
  });
});

describe("the glass bar on scroll", () => {
  test("tucks away scrolling down, comes back scrolling up", async () => {
    render(<SiteNav visible />);
    const shell = screen.getByTestId("nav-bar").parentElement!;
    expect(shell).toHaveAttribute("data-tucked", "false");
    const scrollTo = (y: number) => {
      Object.defineProperty(window, "scrollY", { value: y, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    };
    // (it reads the scroll on the next frame: wait for the result, however busy the machine is)
    scrollTo(800);
    await waitFor(() => expect(shell).toHaveAttribute("data-tucked", "true"));
    scrollTo(600);
    await waitFor(() => expect(shell).toHaveAttribute("data-tucked", "false"));
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });

  test("tabbing into it brings it back", async () => {
    render(<SiteNav visible />);
    const shell = screen.getByTestId("nav-bar").parentElement!;
    Object.defineProperty(window, "scrollY", { value: 900, configurable: true });
    window.dispatchEvent(new Event("scroll"));
    await new Promise((r) => setTimeout(r, 40));
    expect(shell).toHaveAttribute("data-tucked", "true");
    act(() => screen.getByRole("link", { name: "Arij Ben Hammadi, home" }).focus());
    expect(shell).toHaveAttribute("data-tucked", "false");
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });
});

test("a CV link in the bar and in the phone menu: downloads the PDF, and says so", async () => {
  const user = userEvent.setup();
  render(<SiteNav visible />);
  const inBar = within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Download CV (PDF)" });
  await user.click(screen.getByRole("button", { name: "Menu" }));
  const inMenu = within(screen.getByRole("navigation", { name: "Menu" })).getByRole("link", { name: "Download CV (PDF)" });
  for (const a of [inBar, inMenu]) {
    expect(a).toHaveAttribute("href", CV_HREF);
    expect(a).toHaveAttribute("download");
  }
  expect(CV_HREF).toMatch(/\.pdf$/);
});
