import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NAV_ITEMS, SiteNav } from "./site-nav";

const EXPECTED = [
  ["01", "Work", "#work"],
  ["02", "The path", "#path"],
  ["03", "About me", "#about"],
  ["04", "Approach", "#approach"],
  ["05", "How I build", "#build"],
  ["06", "Let's talk", "#contact"],
] as const;

test("six items, in order, with numbers and anchors", () => {
  expect(NAV_ITEMS.map((i) => [i.index, i.label, i.href])).toEqual(EXPECTED);
});

test("desktop links render in order with their anchors", () => {
  render(<SiteNav visible />);
  const nav = screen.getByRole("navigation", { name: "Main" });
  const links = within(nav).getAllByRole("link");
  expect(links.map((a) => a.getAttribute("href"))).toEqual(EXPECTED.map((e) => e[2]));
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
