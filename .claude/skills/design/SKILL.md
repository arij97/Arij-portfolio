---
name: design
description: Change how the portfolio looks or feels, and keep the design system (DESIGN.md) true. Use when Arij talks about the look, such as "make this nicer", "I don't like this card", "change the pink", "bigger title", "more space", "smoother animation", "try another layout", or wants to add or change a rule of the design system.
---

# Design

Arij is the designer. Show her options she can see, build exactly the one she picks, and keep DESIGN.md true.

1. **Look first.** Read DESIGN.md, open the section in the browser, and say back in one line what she wants and what stays
   the same. The spot she points at is the exact spot, not its neighbour.
2. **Show two options.** One HTML file in `.mockups/` (never committed): both options side by side, with the site's real
   words, colours and type, at phone and desktop size. They must differ at first glance.
   Skip this when she named the exact change ("make the title bigger").
   **Wait for her pick.** "Neither" means two new ideas, not the same ones adjusted.
3. **Is it inside the design system?** Compare her pick with DESIGN.md: colour, type, corners, spacing, motion, pieces.
   If something isn't in it, tell her which rule it changes and ask: **"Only here, or everywhere?"**
   - **Everywhere:** change the rule in DESIGN.md, the value in `globals.css` (pink and violet also in `src/lib/brand.ts`),
     then every place that uses it. List those places for her. Recheck contrast in both themes. A new colour or
     motion rule also gets a short ADR (`docs/adr/`).
   - **Only here:** build it here and add one line under "Exceptions" in DESIGN.md.
   - The same exception a second time: suggest making it a rule.
4. **Build.** Reuse the pieces in DESIGN.md. Shared look changes in the shared place, once.
   Pictures of the page before you start: you need them for step 5.
5. **Compare.** Before, after and the chosen option, at 375, 480 and 1440 px, light and dark, then keyboard focus and reduced motion.
   Fix each difference. Contrast is measured, not guessed.
6. **Show and save.** Steps 4 to 7 of the change skill. DESIGN.md goes in the same commit as the look.

If she asks for something hard to read or to use, build the closest accessible version and say why in one line.
