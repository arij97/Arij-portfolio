# 0002. Motion with CSS and three.js, no animation library

Accepted. Written down on 2026-12-20 from the existing code and notes.

**Context.** Motion carries the site's idea, "from blur to focus". It has to stay smooth on phones and stop for people who
ask for less motion.

**Decision.** CSS transitions and scroll-driven animations first, sharing the variables in `globals.css` (`--ease-focus`,
`--dur-*`, `--stagger`, `--blur-soft`, `--rise`). What follows the scroll or pointer every frame uses
`requestAnimationFrame` writing through refs. 3D uses `three`, always loaded with a dynamic `import("three")`. No GSAP, no
smooth-scroll library: the page never takes over the scroll.

**Consequences.**
- Every 3D piece is decorative (`aria-hidden`), and the section still works without WebGL and with reduced motion.
- Pure maths is kept in its own tested file, because the animation itself can't be tested in jsdom.
- Change it if a wanted effect would take more code by hand than the library weighs.
