# Project context: Arij Ben Hammadi portfolio

Living state of the project. **Update it at the end of every major task** (see CLAUDE.md).
Permanent rules live in CLAUDE.md; this file says where things are and what's next.

_Last updated: 2026-12-15 (intro: "Blurry vision ?" + focus square; stacked work sheets; pink + violet palette)._

## What it is
A one-page portfolio for Arij Ben Hammadi, Design Engineer. Theme of the whole site: **from blur to focus**.
Next.js 16 app in `~/Documents/Arij-portfolio`, work branch **V1** (never `main`).

## Stack
- Next.js 16.5 (App Router), React 19.3, TypeScript 5. Read `node_modules/next/dist/docs/` before Next-specific code (AGENTS.md).
- Tailwind CSS 4 (`@theme inline` tokens in `src/app/globals.css`), shadcn/Base UI for `ui/button` and `ui/dialog`.
- `simple-icons` (tool logos), `lucide-react`, `@anthropic-ai/sdk` (assistant API route), `vgpu` / `@vgpu/wgsl` (WebGPU, only in unused intro files).
- Tests: Vitest 5 + Testing Library + jsdom (`vitest.config.ts`, `vitest.setup.ts`). Lint: ESLint 10 with Next config (React compiler rules).
- Dev server config for Claude's browser pane: `.claude/launch.json` (`portfolio-dev`, port 3000).

## Page, top to bottom (`src/app/page.tsx`)
| # | Section | Files | Notes |
|---|---|---|---|
| 1 | Intro | `intro/intro.tsx`, `intro/focus-pull.ts` (timings), `intro/pull-clock.ts` | ~3 s, not a gate (no scroll lock, pointer passes through, any scroll/click/touch/key ends it). Opens on a plain cover with "BLURRY / VISION ?" huge, pale and blurred; a decorative `FOCUS 00%` readout counts to 100% as it sharpens (a focus reading, not a loader). Then the pink focus square grows out of the middle: the cover is cut away inside it (clip-path), showing the real hero sharp, until it passes the edges. The hero cards settle inside it (HeroCards reads `pullClock`), logo/nav appear, the card caption rises. No name animation (removed at Arij's request). Reduced motion or a `#link` on arrival: no intro. |
| 2 | Hero | `hero.tsx`, `hero-cards.tsx`, `hero-focus.tsx` | Order: **card fan** (5 capability cards, pinned and turned by scroll like the old wheel, faint "What I do" behind) → headline "From blur to focus." with a movable focus square (drag/arrows, Esc resets; no agents) → hint → Arij's copy → white pills. |
| 3 | Logo strip | `logos/logo-strip.tsx` | "Worked with" marquee, Pause button. |
| 4 | Selected work | `work/work-section.tsx`, `work/work-list.tsx`, `work/projects.ts` | A stack of project sheets like folders (reference: wildyriftian.com, principles only). Each sheet: a folder tab ("Work 01"…, side by side), title, tags, short Blur → Focus story, "View case" button, large preview. md+: sheets stick and each slides over the last, tabs forming a row (native sticky, no scroll take-over). Tones take turns white / black / pink (tone-fixed). Top sheet sharp, covered ones soft. Click anywhere (mouse) or the button opens the case-study popover, rendered through a portal. Phones and reduced motion: sheets just follow each other. |
| 5 | Recommendations | `recommendations/` | Fanned deck of 4 quotes; arrows, keys, swipe. |
| 6 | Approach | `approach/` | Line fills on scroll, square rides it, big numbers in the cards. Motion (Warp Cards principles, our style): steps tip back, soften and show a faint pink/violet edge split near the top/bottom of the screen, flat and sharp in the middle (scroll-driven CSS, gentler on phones); the number rolls up on focus; chips focus in one by one; a decorative "STEP 02 / 05" gauge with five pink pills under the heading. All off with reduced motion. |
| 7 | Toolkit (`#skills`) | `skills/skills.tsx`, `skills/skills-data.ts` | Only the "Daily toolkit" yard of 4 boxes now. `AREAS` (capabilities) also feeds the hero cards; `constellation.tsx` draws the card faces. |
| 8 | About | `about/` | Portrait with focus lens, stamp. |
| 9 | Let's talk | `contact/contact.tsx` | Yellow section (`tone-fixed`, `data-accent`), mailto form on a black card. |
| 10 | Footer | `contact/site-footer.tsx`, `contact/footer-name.tsx` | Big name rising letter by letter; sitting avatar (`public/work/arij-sitting.png`) sits on "HAMMADI". |
| – | Global | `assistant/square-assistant.tsx` + `app/api/assistant/route.ts`, `pixel-field/cursor-trail.tsx`, `site-nav.tsx`, `site-logo.tsx`, `theme/`, `text-motion.tsx` | "Ask about Arij" assistant (needs `ANTHROPIC_API_KEY`), cursor trail, header/nav, theme toggle, text reveals (MaskWords, Decode, TypeOnce). |

## Design system
- **Black and white, pink leading, violet second.** Pure white / pure black backgrounds, grey neutrals. Tokens in `globals.css`:
  - `--accent-brand: #ff0045` pink in both themes: lines, borders, focus marks, large display type (3.9:1 on white, so never small text there; 5.3:1 on black);
  - `--accent-soft: #ff0045` = pink fills, always with black text (5.3:1);
  - `--accent-deep: #4b0489` violet = fills with white text (12.5:1) and glows only; never text or lines on black (1.7:1);
  - `--accent-blue` is a legacy name, same as the accent.
  - Utilities: `bg-brand`, `text-brand`, `border-brand`, `bg-brand-soft`, `bg-brand-deep`.
  - Hard-coded on fixed surfaces: `#ff0045` (contact section, form errors, submit chip, CV chip text), `#4b0489` (the AI tools box).
- **Motion language** (end of `globals.css`): tokens `--ease-focus`, `--dur-hover` .25s, `--dur-reveal` .6s, `--dur-section` 1.2s, `--stagger`, `--blur-soft`, `--rise`. Patterns: `.sheet-rise` (sections rise over the previous one), `.hero-exit` (hero words soften as they leave), `.scroll-focus` (headings focus in on scroll), tactile hero cards (tilt + sheen + side lift), work cards (lean, pink edge, "View case" label), the work progress rail. No GSAP, no smooth-scroll library; CSS scroll-driven animations + rAF through refs; all off with reduced motion.
- **Themes:** light/dark toggle in the header, follows the system until chosen, no-flash head script (`theme/theme.ts`).
  - `html[data-theme]` plus the `.dark` class.
  - Sections are tagged `.tone-dark` / `.tone-light`; colour variables swap where the tone doesn't match the theme.
  - `.tone-fixed` keeps colours as they are.
- **Type:**
  - Archivo condensed (`font-display`, `[font-stretch:75%]`, uppercase, extrabold) for display;
  - Geist for body;
  - IBM Plex Mono for labels (`font-mono text-xs tracking-[0.2em] uppercase`).
- **Motifs:**
  - the focus square: a thin frame plus a small filled handle;
  - blur → focus: soft states use blur, never opacity alone;
  - small accent squares as bullets;
  - giant faint background words.
- **Cards:**
  - white pills with an accent outline;
  - outlined squares with sharp edges and no fill (Selected work);
  - constellation card faces (hero fan).

## Git and delivery
- Branch V1. Last commit (2026-12-15): pink/violet palette, 3 s focus-pull intro, motion language, stacked work sheets, plus the hero cards and contrast fixes. Not pushed yet (Arij pushes with GitHub Desktop).
- **Uncommitted right now:** nothing in `src/`. Kept out of git on purpose: `cv/`, `brand/`; also not committed: `CLAUDE.md`, `docs/HANDOFF.md` (Arij to decide).
- Push with GitHub Desktop (repo `Documents/Arij-portfolio`). The command-line account can't push.
- Kept out of git on purpose: `cv/` (CV HTML, PDF and portrait) and `brand/` (LinkedIn cover).
- CV: `cv/cv.html`, exported with Chrome headless:
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf=Arij-Ben-Hammadi-CV.pdf "file://$PWD/cv.html"` (run in `cv/`).
- Published artifact of the site: https://claude.ai/artifact/3qXR5p4nAU8uadCVfxNdjM. It's out of date; the static-export pipeline must be rebuilt before republishing.

## Pending (most important first)
1. Push V1 with GitHub Desktop. Decide whether `CLAUDE.md` and `docs/HANDOFF.md` belong in git.
2. Intro: check it once by hand with the system's reduced-motion setting on (unit-tested, but the browser pane can't emulate it). axe now passes in both themes apart from item 3.
3. Toolkit boxes: their spoken name "Open {label}" doesn't contain the visible "{n} tools" (axe label-content-name-mismatch, already there before). Tests at `skills/skills.test.tsx` expect "Open {label}".
4. CV:
   - switch the accent to pink `#ff0045` (lines and large type; small accent text on the paper in violet `#4b0489`, 12.5:1);
   - make the Daily toolkit chips match `skills-data.ts` (add Claude Code, Codex, Antigravity, Grok, Claude Design; drop VS Code, Storybook);
   - re-export the PDF.
5. Review `[DRAFT COPY]` (`grep -rn "DRAFT COPY" src`): the intro's "Design Engineer" line, hero hint, "What I do", the AI tool uses, Yessmine's lines.
6. Project screenshots: see `public/work/README.txt` and the `shot` field in `work/projects.ts`.
7. Public CV for the site (`CV_URL` is null in `contact/contact-data.ts`; it must not show the phone number or age).
8. `ANTHROPIC_API_KEY` for the assistant (`.env.local` or the host).
9. Ideas not done:
   - a System/Light/Dark choice instead of the toggle;
   - forced-colours / prefers-contrast testing;
   - the hero card run may be too long (about 2.6 screens; `STEP_VH` in `hero-cards.tsx`).

## Unused leftovers (ask Arij before deleting)
- `src/components/intro/corridor/`, `intro/glass-fractal/`, `intro-state.ts`, `intro-fallback.tsx`, `timeline.ts`, `wipe.ts` (the old spiral wipe) and their tests.
- `src/components/work/work-path.ts` + its test (the old square that rode the project edges); the `.work-square` CSS rules.
- `public/glass-fractal/`, `public/work/arij-avatar.png`.
- `docs/superpowers/` (an old intro spec and plan).
