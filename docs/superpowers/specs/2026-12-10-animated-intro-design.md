# Animated intro: design spec

> Update (2026-12-10): the intro shape is now a **square** with white light (vgpu Triangle LED example, adapted). The scroll handoff ends by blurring the square out as Arij's four-shape mark sharpens in. The visible name was replaced by the blur-in tagline "Designing with clarity".

Date: 2026-12-10 · Branch: V1 · Status: approved in chat, awaiting spec review

## Goal

The first thing a visitor sees on the home page: a premium, minimal, black-and-white 3D moment that introduces Arij, then gets out of the way. It must never block someone in a hurry (for example, a recruiter).

## Visual language

- Near-black background, off-white type, grays. One accent: **#ff3b12**, used sparingly (glow, line, small markers, hover). Never large blocks of color.
- Accent contrast: about 5.9:1 on black (OK for any text), about 3.6:1 on white (large text and shapes only).
- Simple geometric shapes. The intro shape is a triangle, which reads as an "A" for Arij.
- Inspirations: the vgpu "Triangle LED" demo (edge light on a dark shape) and the pacing of dakshgajjar.com. The intro is original: no copied code, shapes or signature.

## Behavior

The intro is the **top of the home page**, not a blocking overlay. Visitors can scroll past it at any time.

| Time | What's on screen |
|---|---|
| 0–0.6s | Near-black. A faint dark-gray triangle outline fades in at center. |
| 0.6–2.0s | An accent light travels along the three edges, like a fuse. Each edge glows as the light passes it. |
| 2.0–2.6s | The glow spreads onto a dark floor under the triangle (a soft reflection). Name fades in below: "Arij Ben Hammadi", then "Senior UX Designer" in small gray capitals. |
| 2.6s on | A small "Scroll" hint appears at the bottom. Pointer movement shifts the light around the triangle (idle state). |
| On scroll | The triangle shrinks and drifts to the top-left, becoming the site logo. The hero headline slides up. |

## Controls and fallbacks

- **Skip:** a "Skip intro" text button in the corner. Clicking anywhere or pressing Esc also skips. Skipping jumps to the end state (lit triangle, name shown) and stays on that screen.
- **Once per visit:** after it has played, coming back to the home page in the same browser tab shows the end state. Stored in `sessionStorage`. If storage isn't available, the intro just plays.
- **Reduced motion** (`prefers-reduced-motion: reduce`): show the end state with no animation and no pointer-driven light.
- **Phones and touch:** same scene at a lower render resolution. With no pointer, the light circles slowly on its own.
- **Loading:** the name shows on near-black right away (plain HTML), while the 3D code loads in the background. The page is never blank.
- **No WebGL / 3D fails:** show a static image of the lit triangle in place of the scene.
- **Screen readers:** the 3D canvas is hidden from assistive tech. The name and title are real text. The skip button is a real, focusable button.

## Hero (placeholder only)

Below the intro there's a minimal hero, so the scroll handoff has something to hand off to:

- Headline: "Unpack the practice." `[DRAFT COPY]`

**The hero gets its own design round later.** This build includes only enough of it to test the handoff.

## Theme change

- Add one accent color token (`--accent-brand: #ff3b12`) to `src/app/globals.css`, available as a Tailwind color.

## Out of scope

- Hero design, navigation, the rest of the home page, case study pages.
- Sound, a loading percentage counter, custom cursor.

## Done when

- The intro plays as described on desktop and phone, and the skip, once-per-visit, reduced-motion and no-WebGL paths each work.
- It looks right at 375px, about 480px and desktop.
- No console errors, and a production build (`npm run build`) passes.
