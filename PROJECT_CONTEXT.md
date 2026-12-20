# Project context: Arij Ben Hammadi portfolio

Living state of the project. **Update it at the end of every major task** (see CLAUDE.md).
Permanent rules live in CLAUDE.md; this file says where things are and what's next.

_Last updated: 2026-12-20 (EY case study hidden, static build for Cloudflare). The page table below is older than the code: check `src/app/page.tsx`._

## What it is
A one-page portfolio for Arij Ben Hammadi, Design Engineer. Theme of the whole site: **from blur to focus**.
Next.js 16 app in `~/Documents/Arij-portfolio`, work branch **V1** (never `main`).

## Stack
- Next.js 16.5 (App Router), React 19.3, TypeScript 5. Read `node_modules/next/dist/docs/` before Next-specific code (AGENTS.md).
- Tailwind CSS 4 (`@theme inline` tokens in `src/app/globals.css`), shadcn/Base UI for `ui/button` and `ui/dialog`.
- `simple-icons` (tool logos), `lucide-react`, `@anthropic-ai/sdk` (assistant API route), `vgpu` / `@vgpu/wgsl` (WebGPU, only in unused intro files).
- `three` (0.181) + `@types/three`: only the hero keychain, loaded with a dynamic import.
- Tests: Vitest 5 + Testing Library + jsdom (`vitest.config.ts`, `vitest.setup.ts`). Lint: ESLint 10 with Next config (React compiler rules).
- Dev server config for Claude's browser pane: `.claude/launch.json` (`portfolio-dev`, port 3000).

## Page, top to bottom (`src/app/page.tsx`)
| # | Section | Files | Notes |
|---|---|---|---|
| 1 | Intro | `intro/intro.tsx`, `intro/focus-pull.ts` (timings), `intro/pull-clock.ts` | ~3 s, not a gate (no scroll lock, pointer passes through, any scroll/click/touch/key ends it). Opens on a plain cover with "BLURRY / VISION ?" huge, pale and blurred; a decorative `FOCUS 00%` readout counts to 100% as it sharpens (a focus reading, not a loader). Then the pink focus square grows out of the middle: the cover is cut away inside it (clip-path), showing the real hero sharp, until it passes the edges. The hero cards settle inside it (HeroCards reads `pullClock`), logo/nav appear, the card caption rises. No name animation (removed at Arij's request). Reduced motion or a `#link` on arrival: no intro. |
| 2 | Hero | `hero.tsx`, `hero-focus.tsx`, `keychain/` | Text on the left (headline with the movable focus square, hint, copy, pills); on the right a three.js keychain (`keychain/keychain.tsx`, scene in `keychain-scene.ts`, maths in `swing.ts`, words in `keychain-data.ts`): metal clip and ring, five tags fanned out (ARIJ, Design Engineer, AI-native, the focus square, FR · EN · AR), facts on their backs. Drops in after the intro, a passing mouse nudges the tags, a tag can be dragged, click / Enter turns it over (real buttons follow the tags). Still at rest. Lazy-loaded; reduced motion = no swing, instant flips; no WebGL = no keychain. Phones: below the text. |
| 3 | Logo strip | `logos/logo-strip.tsx` | "Worked with" marquee, Pause button. |
| 4 | Selected work | `work/work-section.tsx`, `work/work-list.tsx`, `work/projects.ts` | A stack of project sheets like folders (reference: wildyriftian.com, principles only). Each sheet: a folder tab ("Work 01"…, side by side), title, tags, short Blur → Focus story, "View case" button, large preview. md+: sheets stick and each slides over the last, tabs forming a row (native sticky, no scroll take-over). Tones take turns white / black / pink (tone-fixed). Top sheet sharp, covered ones soft. Click anywhere (mouse) or the button opens the case-study popover, rendered through a portal. Phones and reduced motion: sheets just follow each other. |
| 4b | Case study: Cortex | `app/work/cortex/page.tsx`, `case/case-page.tsx`, `case/cortex-data.ts`, `public/work/cortex/*.jpg` | Own page. View case on the Cortex sheet zooms its screenshot to full screen, then opens the page (reduced motion: straight there). Blur → Explore → Focus with 4 screenshots from Arij's Cortex prototype (Welcome, Discovery, Neuro Lens, User flows), taken with headless Chrome. The Tasks / PRDs / Gherkin / Projects screens hold real ClearCompany tickets: described, never shown. Other projects keep the popover until they have material. |
| 5 | Recommendations | `recommendations/` | Fanned deck of 4 quotes; arrows, keys, swipe. |
| 6 | Approach | `approach/approach.tsx`, `approach/track.ts`, `approach/approach-data.ts` | A wheel of step cards after osmo.supply: tabs (Understand · Explore · Design · Prototype · Build, current filled black) above a wide arc; middle card black and sharp, the next one violet, the rest light grey, tilted along the curve; a faint ruler of ticks round the wheel turns with them. Pinned: the scroll turns it step by step; tabs, drag/swipe and arrow keys jump (by scrolling there). Middle card's words focus in, number rolls. Reduced motion / no JS: not pinned, tabs just swap. |
| 7 | Skills (`#skills`) | `skills/skills.tsx`, `skills/skills-data.ts` | Restored as before the cards moved: a pinned wheel of the five capability cards on a large arc (turns with the scroll; drag, click, arrow keys), giant faint title, the active area's details, then the Daily toolkit yard. Pink accent; AI tools box violet `#4b0489` with white text; headings focus in on scroll. |
| 8 | About | `about/about.tsx`, `about/about-data.ts` | "Designing for the human mind", at the page's usual scale. Two columns: left = label, headline "I design for the way people think." (words focus in, "think." red), short intro, career highlights; right = a mind map with Arij's portrait as the core (focus lens + stamp), nodes Human behavior / Perception / Design / Technology round it (hover / click / arrows: red pulse along the link, note below; nodes lean with the mouse). Below, a wave of six cards sliding in from the right and docking (Understand people. black, Simplify complexity. pink, Explore beyond the obvious. violet, all tone-fixed; then 7+ years, 6 teams, 3 languages), words rising as each lands, tilt on hover. Reduced motion: sharp and still. |
| 9 | Let's talk | `contact/contact.tsx` | Yellow section (`tone-fixed`, `data-accent`), mailto form on a black card. |
| 10 | Footer | `contact/site-footer.tsx`, `contact/footer-name.tsx` | Big name rising letter by letter; sitting avatar (`public/work/arij-sitting.png`) sits on "HAMMADI". |
| – | Global | `assistant/square-assistant.tsx` + `app/api/assistant/route.ts`, `pixel-field/cursor-trail.tsx`, `site-nav.tsx`, `site-logo.tsx`, `theme/`, `text-motion.tsx` | "Ask about Arij" assistant (needs `ANTHROPIC_API_KEY`), cursor trail, header/nav, theme toggle, text reveals (MaskWords, Decode, TypeOnce). |
| – | Header | `site-nav.tsx` (rendered by `intro/intro.tsx`) | One floating dark bar (#111, 14px radius), centred at the top in both themes, after brand.ai: Arij's mark, Work + section links (Geist 14px), theme toggle, pink "Let's talk" button. Work (hover/click/Enter) grows the bar into a panel of the five projects (`#work-1`…) + All work; Menu does the same with every link on phones. Esc / click outside / choosing closes. |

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
- **Hosting: Cloudflare, static files only** (being set up). `npm run build` writes the site to `out/`; `wrangler.jsonc` tells Cloudflare to serve it; `public/_headers` holds the security headers. Once Cloudflare is connected, each push to V1 updates the site.
  - No API routes or server code: `output: "export"` in `next.config.ts` makes the build fail on them.
  - Images are served as they are: about 2000 px wide and under 250 KB.
- **EY case study hidden (2026-12-20, Arij's decision)**: page, text and screenshots removed. To restore them: `git checkout a9d6d42 -- public/work/ey-data-modernization src/app/work/ey-data-modernization src/components/case/ey-data-case.tsx src/components/case/ey-data-case.test.tsx src/components/case/ey-data-data.ts`, then put its entry back in `work/projects.ts`.
- Branch V1. Last commit (2026-12-15): hero keychain (three.js), Skills wheel restored, Approach card track, Contact square removed; earlier the same day: Approach scroll motion, the Blurry vision intro, the palette and motion language. Not pushed yet (Arij pushes with GitHub Desktop).
- **Uncommitted right now:** nothing. Kept out of git on purpose: `cv/`, `brand/`.
- Push with GitHub Desktop (repo `Documents/Arij-portfolio`). The command-line account can't push.
- Kept out of git on purpose: `cv/` (CV HTML, PDF and portrait) and `brand/` (LinkedIn cover).
- CV: `cv/cv.html`, exported with Chrome headless:
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf=Arij-Ben-Hammadi-CV.pdf "file://$PWD/cv.html"` (run in `cv/`).
- Published artifact of the site: https://claude.ai/artifact/3qXR5p4nAU8uadCVfxNdjM. It's out of date; the static-export pipeline must be rebuilt before republishing.

## Pending (most important first)
1. Push V1 with GitHub Desktop.
2. Intro: check it once by hand with the system's reduced-motion setting on (unit-tested, but the browser pane can't emulate it). axe now passes in both themes apart from item 3.
3. Toolkit boxes: their spoken name "Open {label}" doesn't contain the visible "{n} tools" (axe label-content-name-mismatch, already there before). Tests at `skills/skills.test.tsx` expect "Open {label}".
4. CV:
   - switch the accent to pink `#ff0045` (lines and large type; small accent text on the paper in violet `#4b0489`, 12.5:1);
   - make the Daily toolkit chips match `skills-data.ts` (add Claude Code, Codex, Antigravity, Grok, Claude Design; drop VS Code, Storybook);
   - re-export the PDF.
5. Review `[DRAFT COPY]` (`grep -rn "DRAFT COPY" src`): the intro's "Design Engineer" line, hero hint, "What I do", the AI tool uses, Yessmine's lines, the Cortex case study (summary, role, tool bodies, the note).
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
- `src/components/hero-cards.tsx` + test and `src/components/skills/constellation.tsx` (the hero card fan; Skills has its own wheel again). The intro's card-arrival code (`cardArrival`, `arrivePose` in `intro/focus-pull.ts`) and the `.fan-card` CSS only serve it.
- `SiteLogo` in `site-logo.tsx` (the old fixed top-left logo; `LogoMark` there is still used) and the `.site-header-item` idea: the header is one bar now.
- The old Approach path CSS (`.approach-fill`, `.approach-marker`, `[data-passed]` stations) in `globals.css`: unused since the card track.
- `public/glass-fractal/`, `public/work/arij-avatar.png`.
- `docs/superpowers/` (an old intro spec and plan).
