import { needsReminder } from "./docs-reminder.mjs";

const commit = 'git add src && git commit -m "fix: menu"';
const site = ["src/components/site-nav.tsx"];

test("a site change with no doc change is sent back", () => {
  expect(needsReminder(commit, site)).toBe(true);
  expect(needsReminder(commit, ["public/cv/cv.pdf"])).toBe(true);
});

test("a doc in the change, or a written reason, lets it through", () => {
  for (const doc of ["PROJECT_CONTEXT.md", "DESIGN.md", "CLAUDE.md", "docs/adr/0006-x.md", ".claude/skills/design/SKILL.md"])
    expect(needsReminder(commit, [...site, doc])).toBe(false);
  expect(needsReminder('git commit -m "fix: typo" -m "Docs: nothing to update, one word"', site)).toBe(false);
  expect(needsReminder('git commit -m "fix: typo" -m "Docs: "', site)).toBe(true);
});

test("tests alone, other files and other commands never trigger it", () => {
  expect(needsReminder(commit, ["src/components/site-nav.test.tsx", "README.md"])).toBe(false);
  expect(needsReminder("git status", site)).toBe(false);
  expect(needsReminder("git log; echo commit", site)).toBe(false);
});
