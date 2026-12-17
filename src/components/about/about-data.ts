// About me: "Designing for the human mind". Facts only from Arij's CV and site; never the age or
// phone number. The hero line and the three philosophy statements are Arij's own words.
// [DRAFT COPY] for Arij to review: the node descriptions, the intro, the highlight lines and the
// snapshot labels. **bold** marks key phrases.

export const LABEL = "About me · Designing for the human mind";

/** The hero line, word by word; `accent` words are red */
export const HEADLINE: readonly { text: string; accent?: boolean }[] = [
  { text: "I" },
  { text: "design" },
  { text: "for" },
  { text: "the" },
  { text: "way" },
  { text: "people" },
  { text: "think.", accent: true },
];

/** The mind map: four nodes around the portrait, off-grid (x, y in % of the map) */
export const NODES: readonly { key: string; title: string; text: string; x: number; y: number }[] = [
  {
    key: "behavior",
    title: "Human behavior",
    text: "What people actually do, not what they say they do. I start from research, personas and observation, and design for the shortcuts people really take.",
    x: 8,
    y: 4,
  },
  {
    key: "perception",
    title: "Perception",
    text: "Attention, memory and visual hierarchy decide what gets seen first. I design for how the brain reads a screen: salience first, meaning second, nothing left to hunt for.",
    x: 92,
    y: 19,
  },
  {
    key: "design",
    title: "Design",
    text: "Systems, not one-offs: foundations, components and tokens that keep every screen clear and consistent, and accessible from the start.",
    x: 6,
    y: 81,
  },
  {
    key: "technology",
    title: "Technology",
    text: "I build what I design: React, HTML and CSS with developers, and AI in the loop to prototype fast and put real interfaces in front of people early.",
    x: 94,
    y: 96,
  },
];

/** [DRAFT COPY] The game's hint, before any neuron is connected */
export const HINT = "Connect the neurons to see how I think: click one, or drag from my photo to it.";

/** [DRAFT COPY] With all four connected */
export const DONE =
  "That's the whole network: people first, then how they perceive, then design, and the technology to build it.";

/** [DRAFT COPY] The cards game: the hint, and the line once all six are face up */
export const CARDS_HINT = "Flip the cards to see how I think.";
export const CARDS_DONE = "That's the whole hand.";

export const INTRO =
  "I’m **Arij Ben Hammadi**, a Design Engineer at **ClearCompany**. I’m drawn to **neuroscience, cognitive psychology and human perception**, and I bring them into design and code to turn complexity into clarity.";

/** Career highlights, most recent first (no dates: only what the CV states) */
/** The shapes a building in the career town can take (about.tsx CareerTown): kept as simple as can be */
export type Building = "plain" | "phone" | "tower";

/**
 * Career highlights, as a small town, in Arij's order. Each company is a plain line-drawn building;
 * its height roughly follows the time spent there. Roles and dates from Arij's CV where it has them.
 * [DRAFT COPY] every line. [OPEN: Vistaprint] role and dates. [OPEN: Avidia] role and dates (the HR
 * mobile app). An empty date isn't shown.
 */
export const HIGHLIGHTS: readonly {
  key: string;
  org: string;
  role: string;
  dates: string;
  line: string;
  shape: Building;
  height: number;
  now?: boolean;
}[] = [
  { key: "vistaprint", org: "Vistaprint", role: "A Cimpress business", dates: "", line: "Design for Cimpress's best-known brand, where small businesses make their print and marketing.", shape: "plain", height: 96 },
  { key: "cimpress", org: "Cimpress", role: "Product operations specialist", dates: "2019 – 2024", line: "Five years bringing user-centred design to multidisciplinary teams: personas, prototypes, WCAG accessibility, workshops.", shape: "plain", height: 150 },
  { key: "winderon", org: "Winderon", role: "UI/UX designer · Meta-Brain Labs", dates: "2019", line: "Rapid prototyping, and React components built with the product team.", shape: "plain", height: 64 },
  { key: "avidia", org: "Avidia", role: "HR mobile app", dates: "", line: "An HR solution on mobile: everyday HR tasks, designed for the phone.", shape: "phone", height: 84 },
  { key: "ey-lux", org: "EY Luxembourg", role: "UI/UX consultant · Tax & compliance", dates: "2024", line: "Design thinking to streamline tax filing and compliance journeys, with a sharper, more efficient interface.", shape: "plain", height: 76 },
  { key: "ey-canada", org: "EY Canada", role: "UI/UX consultant · GenAI data", dates: "2024", line: "Generative AI, smart sorting and dynamic maps, turning dense data tools into ones people decide with.", shape: "plain", height: 100 },
  { key: "clearcompany", org: "ClearCompany", role: "Design Engineer", dates: "2024 – now", line: "Talent acquisition: mapping the recruiter's workflow and designing AI screening, prototyped with Claude Code.", shape: "tower", height: 132, now: true },
];



/** Three statements, the first three cards of the wave; the accent word is the card's title */
export const PHILOSOPHY: readonly { before: string; accent: string }[] = [
  { before: "Understand", accent: "people." },
  { before: "Simplify", accent: "complexity." },
  { before: "Explore beyond", accent: "the obvious." },
];

export const STATS: readonly { value: number; suffix: string; label: string }[] = [
  { value: 7, suffix: "+", label: "Years in design" }, // since 2019 (CV)
  { value: 6, suffix: "", label: "Teams worked with" }, // the "Worked with" strip
  { value: 3, suffix: "", label: "Languages · FR EN AR" }, // French, English, Arabic
];

export const LANGUAGES = ["French", "English", "Arabic"] as const;

export const PORTRAIT = {
  src: "/about/arij-ben-hammadi.jpg",
  alt: "Arij Ben Hammadi smiling, arms crossed, in a bright studio",
  width: 1240,
  height: 1610,
};

/** Text on the rotating stamp (repeats around the circle) */
export const STAMP = "Design engineer · Blur to focus · ";
