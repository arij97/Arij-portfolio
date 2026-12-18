// What the hero computer's screen shows (screen-model.ts), one picture at a time: Arij's work.
// Screenshots are Cortex's own example screens (public/work/cortex/); the rest are title cards drawn
// in code in her style. Each has a caption for screen readers. [DRAFT COPY] the titles and captions.

export type Slide =
  | { kind: "image"; src: string; caption: string }
  | { kind: "title"; title: string; sub: string; caption: string };

export const SLIDES: readonly Slide[] = [
  { kind: "title", title: "From blur to focus", sub: "Design engineer · portfolio", caption: "Title screen: From blur to focus. Design engineer, portfolio." },
  { kind: "image", src: "/work/cortex/lens.jpg", caption: "KORA · Cortex: the Neuro Lens scoring a sample screen for attention, contrast and memory." },
  { kind: "image", src: "/work/cortex/discovery.jpg", caption: "KORA · Cortex: Discovery, with the five design-thinking stages and two personas." },
  { kind: "title", title: "ClearCompany", sub: "Talent acquisition · AI screening", caption: "ClearCompany: talent acquisition research and AI screening design." },
  { kind: "image", src: "/work/cortex/flows.jpg", caption: "KORA · Cortex: a user flow drawn from plain text, one decision flagged." },
  { kind: "title", title: "EY", sub: "GenAI data · Tax & compliance", caption: "EY: GenAI data tools in Canada, tax and compliance journeys in Luxembourg." },
];

/** The next picture: ← (−1) and → (+1), round and round */
export const nextSlide = (i: number, dir: -1 | 1, n = SLIDES.length) => (((i + dir) % n) + n) % n;

/** [DRAFT COPY] The ticker under the screen, and the stickers on the case */
export const TICKER = "DESIGN ENGINEER · BLUR TO FOCUS · AI IN THE LOOP · RESEARCH · PROTOTYPES · CODE · ";
export const STICKERS = { focus: "BLUR → FOCUS", trio: "DESIGN · CODE · AI" } as const;
