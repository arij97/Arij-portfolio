import userEvent from "@testing-library/user-event";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { pullClock } from "@/components/intro/pull-clock";
import { AREAS } from "@/components/skills/skills-data";
import { HeroCards, fanPose, runProgress, settle, tiltPose } from "./hero-cards";

/** Reduced motion on (not pinned, so clicks and keys switch cards directly) or off */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") && reduced, addEventListener() {}, removeEventListener() {} }));
beforeEach(() => motion(true));
afterEach(() => vi.unstubAllGlobals());

const tabs = () => screen.getAllByRole("tab");
const panel = () => screen.getByRole("tabpanel");

test("five cards, as tabs in a group named without the word 'skills'", () => {
  render(<HeroCards />);
  expect(screen.getByRole("tablist", { name: "What I do" })).toBeInTheDocument();
  expect(tabs().map((t) => t.getAttribute("aria-label"))).toEqual(
    AREAS.map((a, i) => `No. 0${i + 1} · ${a.title}`),
  );
  expect(screen.queryByText(/skills/i)).toBeNull();
});

test("the first card starts in focus; a quiet line under it says what it is and covers", () => {
  render(<HeroCards />);
  expect(tabs()[0]).toHaveAttribute("aria-selected", "true");
  expect(panel()).toHaveAttribute("aria-live", "polite");
  const name = within(panel()).getByTestId("hero-card-name");
  expect(name).toHaveTextContent(`01 · ${AREAS[0]!.title}`);
  // Subtle next to the cards: small type, muted
  expect(name.className).toContain("text-xs");
  const line = within(panel()).getByText(AREAS[0]!.proof);
  expect(line.className).toContain("text-sm");
  expect(line.className).toContain("text-muted-foreground");
  expect(within(panel()).getAllByRole("listitem").map((li) => li.textContent?.replace(/^·/, ""))).toEqual([
    ...AREAS[0]!.skills,
  ]);
});

test("clicking a side card brings it to the middle", async () => {
  const user = userEvent.setup();
  render(<HeroCards />);
  await user.click(tabs()[1]!);
  expect(tabs()[1]).toHaveAttribute("aria-selected", "true");
  expect(within(panel()).getByTestId("hero-card-name")).toHaveTextContent(AREAS[1]!.title);
});

test("arrow keys, Home and End move between cards; only the chosen one is a tab stop", () => {
  render(<HeroCards />);
  fireEvent.keyDown(tabs()[0]!, { key: "ArrowRight" });
  expect(tabs()[1]).toHaveAttribute("aria-selected", "true");
  expect(tabs()[1]).toHaveFocus();
  fireEvent.keyDown(tabs()[1]!, { key: "Home" });
  expect(tabs()[0]).toHaveAttribute("aria-selected", "true");
  fireEvent.keyDown(tabs()[0]!, { key: "End" });
  expect(tabs()[4]).toHaveAttribute("aria-selected", "true");
  expect(tabs().map((t) => t.tabIndex)).toEqual([-1, -1, -1, -1, 0]);
});

test("swiping the fan moves one card", () => {
  render(<HeroCards />);
  const fan = screen.getByRole("tablist");
  fireEvent.pointerDown(fan, { clientX: 300, button: 0 });
  fireEvent.pointerUp(fan, { clientX: 200 });
  expect(tabs()[1]).toHaveAttribute("aria-selected", "true");
});

test("the fan: the middle card upright and sharp; neighbours spread, tilt away and blur", () => {
  expect(fanPose(0)).toMatchObject({ x: 0, y: 0, rotate: 0, scale: 1, blur: 0 });
  const right = fanPose(1);
  const left = fanPose(-1);
  expect(right.x).toBeGreaterThan(0);
  expect(left.x).toBe(-right.x);
  expect(right.rotate).toBeGreaterThan(0);
  expect(right.blur).toBeGreaterThan(0);
  expect(fanPose(2).y).toBeGreaterThan(right.y); // dips on an arc
  expect(fanPose(3).shown).toBe(false);
});

test("with motion it's pinned like the old wheel: a tall run the fan sticks inside while it turns", () => {
  motion(false);
  render(<HeroCards />);
  const run = screen.getByTestId("hero-cards-run");
  expect(run).toHaveAttribute("data-pinned", "true");
  expect(run.style.height).toMatch(/vh$/);
  expect(run.firstElementChild!.className).toContain("sticky");
});

test("reduced motion: not pinned, no tall run", () => {
  render(<HeroCards />);
  const run = screen.getByTestId("hero-cards-run");
  expect(run).toHaveAttribute("data-pinned", "false");
  expect(run.style.height).toBe("");
});

test("scroll maths: progress runs 0 to 1 across the pinned run; it rests on each card, then glides", () => {
  expect(runProgress(0, 2000, 800)).toBe(0);
  expect(runProgress(-600, 2000, 800)).toBeCloseTo(0.5);
  expect(runProgress(-5000, 2000, 800)).toBe(1);
  expect(settle(1.1)).toBe(1);
  expect(settle(1.5)).toBeCloseTo(1.5);
  expect(settle(1.9)).toBe(2);
});

test("arrival with the intro: the caption and 'What I do' rise in step with the pull, then hand back", () => {
  motion(false);
  vi.useFakeTimers();
  try {
    pullClock.start(performance.now());
    render(<HeroCards />);
    const ghost = screen.getByTestId("hero-cards-ghost");
    act(() => vi.advanceTimersByTime(50));
    // Early on: the ghost has barely started and the caption hasn't risen
    expect(Number(ghost.style.opacity)).toBeLessThan(0.1);
    expect(panel().style.opacity).toBe("0");
    pullClock.stop();
    act(() => vi.advanceTimersByTime(50));
    // Over: their own styles again
    expect(ghost.style.opacity).toBe("");
    expect(panel().style.opacity).toBe("");
  } finally {
    pullClock.stop();
    vi.useRealTimers();
  }
});

test("a huge faint phrase sits behind the fan; decorative, and still no 'skills' word", () => {
  render(<HeroCards />);
  const ghost = screen.getByTestId("hero-cards-ghost");
  expect(ghost).toHaveAttribute("aria-hidden", "true");
  expect(ghost).toHaveTextContent("What I do");
  expect(ghost.textContent).not.toMatch(/skills/i);
});

test("tactile: the middle card leans toward the pointer, a few degrees at most, sheen under it", () => {
  expect(tiltPose(0, 0)).toEqual({ rx: -0, ry: 0, sx: 50, sy: 50 });
  const right = tiltPose(1, 0);
  expect(right.ry).toBeGreaterThan(0); // turns toward the pointer on the right
  expect(right.sx).toBeGreaterThan(50);
  const top = tiltPose(0, -1);
  expect(top.rx).toBeGreaterThan(0); // tips back toward the pointer at the top
  expect(top.sy).toBeLessThan(50);
  // never more than a few degrees, even if the pointer is far off the card
  const far = tiltPose(9, 9);
  expect(Math.abs(far.rx)).toBeLessThanOrEqual(6);
  expect(Math.abs(far.ry)).toBeLessThanOrEqual(8);
});
