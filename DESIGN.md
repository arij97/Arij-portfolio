# Design system

How the site looks, in one place. Read it before any visual change; change it in the same commit as the look.
The values live in `src/app/globals.css`. This file says when to use them.

**Idea: from blur to focus.** Things arrive soft and become sharp. The site is black and white so the work is the colour.

## Colour
| Use | Class | Rule |
|---|---|---|
| Pink, the one thing that matters | `bg-brand` `text-brand` `border-brand` | Text on a pink fill is black. On white: lines, marks and large type only |
| Small pink text | `text-brand-ink` | Darker on white, so it stays readable |
| Violet, the quiet second | `bg-brand-deep` | Fills only, with white text. Never text or lines on black |
| Everything else | `neutral-50` … `neutral-950`, `white`, `black` | |

- Pink and violet are never typed by hand: a test refuses it. Canvas and three.js import them from `src/lib/brand.ts`.
- Each section is `.tone-light` or `.tone-dark` and swaps with the theme. `.tone-fixed` never swaps.
- Contrast, in both themes: 4.5:1 for text, 3:1 for large type, lines and icons.

## Type
| Use | Classes |
|---|---|
| Headlines: Archivo, condensed capitals | `font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl` |
| Text: Geist | the default |
| Small labels: IBM Plex Mono, spaced capitals | `font-mono text-xs tracking-[0.2em] uppercase` (`label` in `case/case-page.tsx`) |

## Shape and space
- Home page: square corners. Case studies: panels `rounded-[14px]`, buttons `rounded-[9px]`.
- Case pages: `max-w-6xl`, `px-4 sm:px-10`. Buttons and links at least 44px high (`min-h-11`).
- Checked at 375, 480 and 1440 px. Never a sideways scroll.

## Motion
| Use | Token |
|---|---|
| Every movement | `--ease-focus` |
| Hover / arriving / whole section | `--dur-hover` .25s / `--dur-reveal` .6s / `--dur-section` 1.2s |
| One after another | `--stagger` 70ms |
| Softness and distance on arrival | `--blur-soft` 8px, `--rise` 24px |

- What moves by itself can be paused. With reduced motion: nothing moves, same content.
- The page never takes over the scroll. No animation library (ADR 0002).

## Pieces to reuse
- **Focus square:** a thin pink frame with a small filled handle at its corner. Small pink squares are the bullets.
- **Comes into focus:** `useComesIntoFocus` (`work/focus-card.tsx`), `.scroll-focus` for headings, `.sheet-rise` for a
  section sliding over the last one.
- **Words:** `MaskWords`, `Decode`, `TypeOnce` (`text-motion.tsx`).
- **Case studies:** `CaseBar`, `Stage`, `label`, `focusRing` (`case/case-page.tsx`).

## Don't
A third colour, gradients as decoration, soft states made with opacity alone, meaning carried by colour alone.

## Exceptions
One line each: where, what differs, why, date.
- Hero: a light grey room (`#e9e9e9`) in both themes, not white, so the white screens stand out. 2026-12-20.
