# Project context: Arij Ben Hammadi portfolio

Where things are and what's next. Permanent rules live in CLAUDE.md, the reasons in `docs/adr/`.

_Last updated: 2026-12-20 (checked against the code; agent setup; Cloudflare; EY case study removed)._

## What it is
A one-page portfolio for Arij Ben Hammadi, Design Engineer, plus five case studies. Theme: **from blur to focus**.
Live at https://arijbenhammadi.com. On Arij's Mac the repo is `~/Documents/Arij-portfolio`.

## Stack
- Next.js 16.5 (App Router, static export), React 19.3, TypeScript 5, Tailwind CSS 4 (tokens in `src/app/globals.css`).
- `three`, loaded with a dynamic import: intro grid, hero square, folder clips, footer name.
- `vgpu` / `@vgpu/wgsl` (WebGPU): the glass ripple on featured screenshots. `simple-icons`: tool logos.
- Tests: Vitest 5, Testing Library, jsdom. Lint: ESLint 10 with the React compiler rules.
- Unused packages: `@anthropic-ai/sdk` (the chatbot is gone).

## Page, top to bottom (`src/app/page.tsx`)
Paths are in `src/components/`. Each component's doc comment has the full behaviour.

| # | Section | Files | What the visitor sees |
|---|---|---|---|
| 1 | Intro | `intro/intro.tsx`, `intro-scene.tsx`, `intro-grid.ts`, `eyes.ts` | A grid of white and grey cells with one black card. The card flips (click, or by itself after about 3 s), fills the screen and fades to the hero. Skip button, Esc or scroll. None with reduced motion or a `#link`. |
| 2 | Hero | `hero.tsx`, `hero-hopper.tsx`, `hero-pattern.tsx`, `scroll-cue.tsx` | White screen, huge "From blur to focus." The pink focus square hops from letter to letter, sharpening each, then jumps into the grey grid on the right. |
| 3 | Logo strip | `logos/logo-strip.tsx` | "Worked with" company names moving slowly, sharp in the middle. |
| 4 | Work (`#work`) | `work/work-section.tsx`, `work-list.tsx`, `work-shot.tsx`, `folder-clip.tsx`, `projects.ts` | Five project sheets stacked like folders; featured ones held by a binder clip. View case zooms the screenshot into the case page. |
| 5 | Recommendations | `recommendations/recommendations.tsx`, `warp/` | Cards on a bent track, playing by itself with a pause. Click one to read it in full. |
| 6 | Approach (`#approach`) | `approach/approach.tsx`, `approach-data.ts` | Five steps; the scroll moves sideways through statement and tile panels. Stacked on phones. |
| 7 | Skills (`#skills`) | `skills/skills.tsx`, `skills-data.ts` | Black. A wheel of five cards turned by the scroll, then the Daily toolkit boxes. |
| 8 | About (`#about`) | `about/about.tsx`, `about-data.ts` | Words and career highlights on the left, portrait with a mind map on the right, then a hand of six flip cards. |
| 9 | Let's talk (`#contact`) | `contact/contact.tsx`, `contact-neurons.tsx`, `contact-data.ts` | Black, one white card that flips to the email, links and a form. The form opens the visitor's own email app. |
| 10 | Footer | `contact/site-footer.tsx`, `footer-name.tsx`, `kinetic-name.tsx` | Big name with a four-second letter animation; Arij's avatar sits on it. |
| – | Everywhere | `site-nav.tsx`, `theme/`, `pixel-field/cursor-trail.tsx`, `text-motion.tsx` | White glass header, light/dark toggle, square cursor trail, text reveals. |

**Case studies:** `src/app/work/{talent-acquisition,cortex,ai-re,avidia,winderon}/page.tsx`, each with its component and
words in `case/`. Images in `public/work/<name>/` (Talent Acquisition: `ta/`).

## Design system
- **Colour** (ADR 0003): black, white and greys. Pink `#ff0045` leads, violet `#4b0489` is the quiet second.
  `--accent-blue` is an old name for the pink.
- **Themes:** toggle in the header, follows the system until chosen. Sections are tagged `.tone-light` / `.tone-dark`;
  `.tone-fixed` keeps its colours.
- **Type:** Archivo condensed, uppercase, extrabold for display (`font-display`, `[font-stretch:75%]`); Geist for text;
  IBM Plex Mono for small labels (`font-mono text-xs tracking-[0.2em] uppercase`).
- **Motion** (ADR 0002): `--ease-focus`, `--dur-hover` .25s, `--dur-reveal` .6s, `--dur-section` 1.2s, `--stagger`,
  `--blur-soft`, `--rise`. Shared classes: `.sheet-rise`, `.scroll-focus`.
- **Motifs:** the focus square (thin frame, small filled handle); soft states use blur, not opacity alone; small pink squares
  as bullets; sharp square tiles.

## Delivery
- Work goes on `develop`; merging it into V1 publishes: Cloudflare builds every push to V1 (ADR 0001). GitHub runs
  `npm run check` on V1 only (`.github/workflows/check.yml`): on `develop`, run it yourself before pushing.
- `public/_headers` holds the security headers, `wrangler.jsonc` the Cloudflare settings.
- CV: source in `cv/` on Arij's Mac only. The public copy is `public/cv/arij-ben-hammadi-cv.pdf` (no phone, no age).
  Export: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf=Arij-Ben-Hammadi-CV.pdf "file://$PWD/cv.html"` (run in `cv/`).
- **EY case study removed (2026-12-20)** until EY's permission is confirmed. To restore it:
  `git checkout a9d6d42 -- public/work/ey-data-modernization src/app/work/ey-data-modernization src/components/case/ey-data-case.tsx src/components/case/ey-data-case.test.tsx src/components/case/ey-data-data.ts`,
  then put its entry back in `work/projects.ts`.

## Pending (most important first)
1. **Two menu links go nowhere:** "The path" (`#path`) and "How I build" (`#build`) in `site-nav.tsx`; no section has those
   names. Arij decides where they go (the career part of About and Skills look like the closest).
2. Review every `[DRAFT COPY]` and `[OPEN: …]` (`git grep -n "DRAFT COPY\|\[OPEN" -- src`).
3. Remove the unused leftovers below, once Arij agrees.
4. Design system: one reference page, tokens instead of the hand-typed pink, unused CSS out of `globals.css` (2,200 lines).
5. Toolkit boxes: the spoken name "Open {label}" lacks the visible "{n} tools" (known axe flag, `skills/skills.test.tsx`).
6. `CV_URL` in `contact/contact-data.ts` is still null: the header has the CV link, the contact card doesn't.
7. CV source: pink accent, and a toolkit that matches `skills-data.ts`.
8. Ideas: a System / Light / Dark choice; forced-colours and prefers-contrast testing.

## Unused leftovers: not on the site (ask Arij before deleting)
About 70 files, with their tests. Paths in `src/components/`:
- **Old heroes:** `hero-agents`, `hero-cards`, `hero-deck`, `hero-focus`, `hero-logo-*`, `hero-room*`, `hero-thread*`,
  `thread-finish`, `morph-tile`, `motion-pause`, `focus-heading`, `surprise-dialog`, `keychain/`, `neural/`.
- **Old intros:** `intro/corridor/`, `intro/glass-fractal/`, `intro/{focus-pull,intro-fallback,intro-state,timeline,wipe}`.
- **Old sections:** `approach/{duo-card,fold,track}`, `recommendations/throw.ts`, `skills/constellation.tsx`,
  `work/work-path.ts`, `pixel-field/pixel-math.ts`.
- **Old chatbot:** `assistant/square-assistant.tsx`, `src/lib/assistant/`. (`assistant/ask.ts` is still imported by `work/`.)
- **Never used:** `ui/button.tsx`, `ui/dialog.tsx`.
- **Other:** `public/glass-fractal/`, `public/work/arij-avatar.png`, the starter SVGs in `public/`, `docs/superpowers/`.
