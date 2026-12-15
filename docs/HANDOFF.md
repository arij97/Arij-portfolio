# Portfolio: where things stand (hand-over, Dec 2026)

Next.js 16 site in `~/Documents/Arij-portfolio`, branch **V1**. Never commit to `main`.

## Git
- Local V1 is **11 commits ahead** of GitHub (GitHub is at `0cc792c`). Push with GitHub Desktop
  (repo **Documents/Arij-portfolio**, not the empty `Downloads/Arij-portfolio`) → Push origin.
  The command line is signed in as `abenhamadi-cc`, which can't push (403).
- Not committed on purpose: `cv/` (CV PDF + source), `brand/` (LinkedIn cover).

## Run and check
- `npm run dev` (localhost:3000), `npx vitest run` (238 tests), `npx eslint src`, `npm run build`.
- Every change: check 375px, ~480px and desktop, light and dark, and run axe
  (copy `node_modules/axe-core/axe.min.js` to `public/__axe-temp.js`, delete it after).

## Page, top to bottom
1. **Intro** (`intro/`, `intro/corridor/`): dark corridor, small rounded red doorway, a faded figure
   walks to it as the loader fills; then the view flies through the light. Still CSS fallback for no
   WebGPU / reduced motion. Old orb files (`intro/glass-fractal/`, `public/glass-fractal/`) are unused.
2. **Hero** (`hero.tsx`, `hero-focus.tsx`): centred big "From blur to focus."; a movable red focus
   square (frame + filled handle) starts on "FO": drag or arrow keys blur everything outside it,
   Esc resets. Visible hint line, bigger copy, square pills, red glow sweeping left↔right.
3. **Logo strip**, then **Selected work** (`work/`): all five projects in a grid sized by importance;
   screenshot slots (add `shot` in `projects.ts`, files in `public/work/`).
4. **Recommendations** (`recommendations/`): 4 cards (Yessmine added) fanned in perspective; click a
   side card, arrows, keys or swipe. No red glow behind text.
5. **Approach** (`approach/`): red line on the left fills as you scroll, the hollow square rides it;
   big red numbers inside each card (filled when passed, outlined ahead); card in focus lifts.
6. **Skills** (`skills/`): turning card wheel, then the **Daily toolkit** as a yard of 4 boxes
   (AI tools, Design, Build, Collaborate) under a crane rail; opening one shows its card.
7. **About**, **Let's talk** (`contact/`), **footer**: text motion (`text-motion.tsx`): mask-reveal
   words, decoding labels, typed email, drawn underlines, footer letters rising.

## System
- **Themes** (`theme/`): light/dark toggle in the header; follows the system until chosen; no-flash
  head script. Sections are tagged `.tone-dark` / `.tone-light`; the theme swaps colour variables when
  they don't match (`globals.css`, "Themes"). `.tone-fixed` keeps colours (intro, red contact).
- Accent `#F0251D`; fonts Archivo (condensed display), Geist, IBM Plex Mono.
- Accessibility: axe 0 violations both themes at last check; soft states use blur only, never
  opacity; everything works with reduced motion.

## Open items
- Draft copy to review (marked `[DRAFT COPY]`): hero hint line, AI tool uses for Claude Code, Codex,
  Antigravity, Grok; Yessmine's relationship line and pull quote.
- Screenshots for the five projects.
- Public CV for the site (`CV_URL` is null; the CV must not show phone or age) and availability text.
- Logos for tools Simple Icons doesn't have; `ANTHROPIC_API_KEY` for the assistant.
- Accessibility-skills suggestions not done: a three-way System/Light/Dark choice instead of the
  toggle; forced-colours / prefers-contrast testing.
- Artifact of the site: https://claude.ai/artifact/3qXR5p4nAU8uadCVfxNdjM (rebuild pipeline in the
  old session's scratchpad: static export copy + `prep_artifact.py`; a new session must recreate it).
- Never publish the phone number or age from the CV.
