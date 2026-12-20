/** The hero's words. All Arij's own. */
export const HEADLINE = ["From blur", "to focus."];
export const SENTENCE = "I turn blurred ideas into clear, working experiences.";
export const COPY =
  "I’m a Design Engineer bridging design, code, and AI to turn complexity into clarity. From the first pixel to the final build, I make things happen.";
export const NAME = "Arij Ben Hammadi";
export const ROLE = "Design Engineer";
/** [DRAFT COPY] */
export const CUE = "Scroll to put them on";

export const SITTING = { src: "/work/arij-sitting.webp", width: 618, height: 900, px: 618 };

/** The room: Arij's own work around her. Width and place in the scene's units, on a wide and on a tall screen; `ry` turns it towards her; `leaves`: it clears away for the words; `px`: wide enough for the biggest it gets on screen. */
export const SHOTS = [
  { src: "/work/winderon/hero.webp", w: 3.6, px: 1024, ry: -0.18, wide: [2.5, 1.35, -3.6], tall: [0.9, 2.1, -3.6], leaves: false },
  { src: "/work/cortex/lens.webp", w: 3.3, px: 1024, ry: 0.2, wide: [-2.5, 1.2, -3.2], tall: [-1.1, 1, -3.2], leaves: true },
  { src: "/work/ai-re/dashboard.webp", w: 3, px: 1024, ry: -0.4, wide: [4.6, -0.2, -2.2], tall: [2.3, 0.1, -2.6], leaves: false },
  { src: "/work/ta/dashboard.webp", w: 2.3, px: 1024, ry: 0.4, wide: [-3.3, -0.55, -1.7], tall: [-1.35, -0.6, -1.9], leaves: true },
  { src: "/work/avidia/home.webp", w: 0.82, px: 512, ry: -0.25, wide: [1.95, -0.5, -0.7], tall: [1.05, -0.8, -0.7], leaves: false },
] as const;
