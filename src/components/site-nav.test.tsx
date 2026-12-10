import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NAV_ITEMS, SiteNav } from "./site-nav";

const EXPECTED = [
  ["Work", "#work"],
  ["The path", "#path"],
  ["About me", "#about"],
  ["Approach", "#approach"],
  ["How I build", "#build"],
  ["Let's talk", "#contact"],
] as const;

test("six items, in order, with anchors and no numbers", () => {
  expect(NAV_ITEMS.map((i) => [i.label, i.href])).toEqual(EXPECTED);
  expect(NAV_ITEMS.some((i) => "index" in i)).toBe(false);
});

test("no 01–06 numbers on screen", () => {
  render(<SiteNav visible />);
  expect(screen.queryByText(/^0\d$/)).toBeNull();
});

test("desktop links render in order with their anchors", () => {
  render(<SiteNav visible />);
  const nav = screen.getByRole("navigation", { name: "Main" });
  const links = within(nav).getAllByRole("link");
  expect(links.map((a) => a.getAttribute("href"))).toEqual(EXPECTED.map((e) => e[1]));
  expect(links[1]).toHaveAccessibleName("The path");
});

test("hidden nav is inert, so its links can't be tabbed to", () => {
  const { container } = render(<SiteNav visible={false} />);
  expect(container.firstElementChild).toHaveAttribute("inert");
});

test("phone menu opens with all six links and closes with Esc", async () => {
  const user = userEvent.setup();
  render(<SiteNav visible />);
  await user.click(screen.getByRole("button", { name: "Menu" }));
  const dialog = await screen.findByRole("dialog", { name: "Menu" });
  expect(within(dialog).getAllByRole("link")).toHaveLength(6);
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("choosing a link in the phone menu closes it", async () => {
  const user = userEvent.setup();
  render(<SiteNav visible />);
  await user.click(screen.getByRole("button", { name: "Menu" }));
  const dialog = await screen.findByRole("dialog", { name: "Menu" });
  await user.click(within(dialog).getByRole("link", { name: "Approach" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});
