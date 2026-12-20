# 0003. Black and white, pink leading; themes by section tone

Accepted. Written down on 2026-12-20 from the existing code and notes.

**Context.** The work is the colourful part; the site around it stays quiet. Sections are designed light or dark, and
visitors can still choose a theme.

**Decision.** Neutrals, with pink `#ff0045` for the one thing that matters and violet `#4b0489` as a quiet second. Each
section is tagged `.tone-light` or `.tone-dark`; the theme swaps its colour variables when they don't match. `.tone-fixed`
keeps its colours in both themes.

**Consequences.**
- Pink on white is 3.9:1: lines, marks and large type only. Small pink text uses `text-brand-ink` (`#d9003b` on light, 5.2:1).
- Text on a pink fill is black (5.3:1). Text on violet is white (12.5:1). Violet is never text or lines on black (1.7:1).
- Colours are written as tokens. Pink is still typed by hand in many places; replacing those is part of the design system work.
