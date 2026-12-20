@AGENTS.md
@PROJECT_CONTEXT.md

# Working on Arij's portfolio

Permanent rules. What's on the page and what's next: PROJECT_CONTEXT.md (loaded above).
Why it's built this way: `docs/adr/`. Read the matching ADR before changing one of those choices.

**Work on `develop`. V1 is the live site:** every push to V1 publishes to https://arijbenhammadi.com. develop is merged into
V1 only when Arij or Iyed says to publish.

## How to work
- **Two skills do the work:** `change` for any request, `design` for how it looks. Use the matching one without being asked.
- **DESIGN.md is the design system.** Read it before anything visual. When the look changes, it changes in the same commit.
- **Continue, don't rebuild.** Extend what's in the section's folder. Old versions live in the git history only.
- **Anything visual: plan first.** Say in a few lines what will change on screen, then wait for the go. One change at a time.
- Live code is what `src/app/page.tsx` and `src/app/work/*/page.tsx` import. When a new version replaces an old one, list the
  files and CSS it leaves unused and ask to delete them in the same task.
- Ask before deleting or renaming files.

## Keeping the docs true
Update them yourself, in the same commit as the change. Replace old text, don't add history.

| What happened | Update |
|---|---|
| A section, file, package or pending task changed | PROJECT_CONTEXT.md, and its "Last updated" |
| The look changed everywhere, or an exception was made | DESIGN.md |
| A choice costly to undo (hosting, a library, the colour or motion system) | A short ADR in `docs/adr/` |
| Arij corrected a mistake | One dated line: the skill it happened in, or here if it applies everywhere |

A hook stops a commit that changes the site and none of these. If nothing needs updating, say why in the commit message:
`Docs: <reason>`.

## Talking with Arij
- She's a designer, not a coder: plain language, 2–3 lines first, details after. Explain choices as what changes on screen.
- Use her own words for copy. Anything you write goes in marked `[DRAFT COPY]` in a code comment next to it.

## Never publish (the repo and the site are public, ADR 0004)
- Arij's phone number, age or home location. `cv/` and `brand/` stay out of git.
- Client material she hasn't cleared: real tickets, names, internal tools, screens with real data. Ask before adding a
  client screenshot.
- Keys or passwords. The site needs none.

## Git
- Commit only when asked, or once Arij has seen the result and said ok (change skill). Only files you changed. Get the latest `develop` first (GitHub Desktop: Fetch, then Pull).
- End commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- On Arij's Mac the command line can't push: she pushes with GitHub Desktop.

## Before calling something done
- `npm run check` passes (lint, tests, types, build).
- Visual changes were looked at in the browser pane (`preview_start` "portfolio-dev"): 375, 480 and 1440 px, light and dark,
  reduced motion, no sideways scroll. If screenshots fail, show the pane first: hidden panes don't run animations.
- axe passes in both themes: copy `node_modules/axe-core/axe.min.js` to `public/__axe-temp.js`, inject it after scrolling the
  whole page, then **delete it**. Recheck flags on elements mid fade-in before fixing.
- Say what you checked and what you didn't.

## Code
- One folder per section in `src/components/<section>/`: the component, its words in `<section>-data.ts`, its test `*.test.tsx`.
- Pure maths (positions, timelines, paths) goes in its own `.ts` file with a unit test.
- Each component's doc comment says what the visitor sees, the keyboard and reduced motion. Update it with the code.
- No server code: no API routes, no server actions (ADR 0001). Images: WebP, about 2000 px wide, under 150 KB.
- React compiler lint: no synchronous `setState` in effects (the existing `eslint-disable-next-line
  react-hooks/set-state-in-effect` pattern only for after-mount browser checks), no ref reads during render.
- Every-frame animation writes styles through refs in `requestAnimationFrame`; React state only for discrete changes.
- Colours come from tokens (DESIGN.md); in canvas and three.js, from `src/lib/brand.ts`. Hard-code a colour only on a `.tone-fixed` surface, with its contrast in a comment.
- `useComesIntoFocus` (`work/focus-card.tsx`) returns `"in" | "out"`. The global `[data-focus="out"]` rule blurs and fades:
  use another attribute (`data-seen`, `data-reveal`) when that isn't wanted.
- jsdom has no layout: guard `Range.getBoundingClientRect` and `getTotalLength`, wrap `setPointerCapture` and `scrollTo`
  in try/catch, skip layout code when sizes are 0, stub `matchMedia` to test reduced motion.

## Accessibility (always, WCAG 2.2 AA)
- Contrast 4.5:1 for text, 3:1 for UI and graphics, in both themes. Text on pink is black; bright pink is never small text on white.
- Controls are buttons or links whose name includes their visible text. Decoration is `aria-hidden="true"`, images `alt=""`.
- Targets at least 44px (`min-h-11`), with a visible focus ring.
- Anything that moves on its own can be paused. With `prefers-reduced-motion`: no motion, same content.
- Never colour alone. Text on blurred items is hidden or still passes contrast.
