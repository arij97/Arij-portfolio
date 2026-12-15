@AGENTS.md
@PROJECT_CONTEXT.md

# Working on Arij's portfolio

Permanent instructions. The current state (structure, design tokens, what's done, what's next) is in
PROJECT_CONTEXT.md, loaded above. Start from it; don't re-explore what it already says.

## Session rules
- **Continue, don't rebuild.** Extend existing components and patterns. Never recreate a section,
  helper or style that already exists. Check PROJECT_CONTEXT.md and the section's folder first.
- **Plan first.** For anything visual, say in a few lines what will change on screen, then wait for
  Arij's explicit go. One change at a time.
- **Keep PROJECT_CONTEXT.md current.** At the end of every major task (a section built or changed, a
  design-system change, a commit), update it:
  - the relevant table row or design note;
  - the git state;
  - the Pending list (remove what's done, add what's new);
  - the "Last updated" line.

  Keep it short and current; it's a state file, not a changelog. Don't copy rules from this file into it.
- Ask before deleting or renaming files (including the unused leftovers it lists).

## Talking with Arij
- Plain language: answer in 2–3 lines first, details after. Explain choices as what changes on screen.
- Copy: use Arij's own words. Anything you write goes in marked `[DRAFT COPY]` (in a code comment
  next to it) for her review.
- Never publish her phone number or age (from the CV), anywhere.

## Git
- Work on branch V1. Never commit to `main`. Commit only when Arij asks, and only files you changed.
- Never commit `cv/` or `brand/`.
- End commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Arij pushes with GitHub Desktop; the command line can't push.

## Checks before calling something done
- `npx vitest run`, `npx eslint src`, `npx tsc --noEmit -p .` all pass.
- Look at it in the browser pane (`preview_start` "portfolio-dev"):
  - at 375px, about 480px and desktop, in light and dark;
  - no sideways scroll;
  - with reduced motion.
  - If screenshots fail, show the pane first: hidden panes don't run animations.
- Accessibility (WCAG 2.2 AA): run axe in both themes.
  1. Copy `node_modules/axe-core/axe.min.js` to `public/__axe-temp.js`.
  2. Inject it after scrolling the whole page.
  3. **Delete it afterwards.**

  Flags on elements mid fade-in are transient: recheck before fixing.

## Code conventions
- One folder per section in `src/components/<section>/`:
  - the component;
  - its content in `<section>-data.ts`;
  - a test next to it (`*.test.tsx`).
- Pure maths (positions, timelines, paths) go in their own `.ts` file with a unit test (e.g. `work-path.ts`, `intro/wipe.ts`).
- Client components start with `"use client"`. A short doc comment says what the visitor sees and how it behaves (keyboard, reduced motion).
- Lint rules from the React compiler apply:
  - no synchronous `setState` in effects (use the existing `eslint-disable-next-line react-hooks/set-state-in-effect` pattern only for after-mount browser checks);
  - no ref reads during render.
- Animations driven every frame write styles through refs in `requestAnimationFrame`, not React state.
  React state only changes when something discrete changes (e.g. the active card).
- Colours come from tokens (`bg-brand`, `text-brand`, `border-brand`, `bg-brand-soft`, neutrals).
  Hard-code a colour only on `.tone-fixed` surfaces, and note its contrast in a comment.
- `useComesIntoFocus` (`work/focus-card.tsx`) returns `"in" | "out"`. The global `[data-focus="out"]` rule
  blurs and fades, so use another attribute name (`data-seen`, `data-reveal`) when that isn't wanted.
- jsdom has no layout. Guard `Range.getBoundingClientRect` and `getTotalLength`, wrap `setPointerCapture` and
  `scrollTo` in try/catch, and skip layout-driven code when every measured size is 0.
  Stub `matchMedia` to test reduced motion.

## Accessibility rules (always)
- Text contrast 4.5:1, UI and graphics 3:1, in both themes.
  - Bright yellow never carries text or thin lines on a light background.
  - Text on yellow is black.
- Decorative things get `aria-hidden="true"` (images `alt=""`); real controls are buttons or links with names
  that include their visible text (label in name).
- Targets are at least 44px (`min-h-11`). Every control shows a visible focus ring.
- Anything that moves on its own can be paused. Everything works with `prefers-reduced-motion` (no motion, same content).
- Don't convey meaning by colour alone; soft states use blur, and text on blurred items is hidden or still passes contrast.
