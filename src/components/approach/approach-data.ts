// Approach: how Arij works, in five steps. Step names are Arij's; the statements, paragraphs and
// tiles are [DRAFT COPY] drawn only from Arij's CV and site facts. Nothing invented, nothing internal.

export type Step = {
  /** the big word across the step's tile grid */
  word: string;
  title: string;
  /** the step's statement, its middle part in pink: [before, accent, after] */
  statement: readonly [string, string, string];
  /** the longer paragraph under the statement */
  line: string;
  /** methods, tools and places this shows up (from the CV): the labelled tiles */
  proof: readonly string[];
};

export const APPROACH_INTRO = "From a blurred problem to a working product, with AI in the loop.";

export const STEPS: readonly Step[] = [
  {
    word: "Understand",
    title: "Understand the problem",
    statement: ["I start with ", "people", ", not pixels."],
    line: "Research, analysis and testing to find what’s really in the way: who uses it, what they’re trying to do, where they lose time. At ClearCompany I mapped the recruiter’s hiring loop stage by stage before designing anything.",
    proof: ["Research", "Personas", "User analysis", "Testing", "Workflow mapping", "Cimpress", "EY Canada"],
  },
  {
    word: "Explore",
    title: "Explore possibilities",
    statement: ["Open up ", "options", " before choosing one."],
    line: "Design-thinking methods and workshops with product, engineering and the people who’ll use it. For EY Luxembourg, that’s how we found where tax filing and compliance journeys got stuck.",
    proof: ["Design thinking", "Workshops", "Brainstorming", "Miro", "Balsamiq", "EY Luxembourg"],
  },
  {
    word: "Design",
    title: "Design the experience",
    statement: ["Clear journeys on a ", "system", ", accessible from the start."],
    line: "Interfaces built from components and tokens, with WCAG accessibility designed in, not added at the end. Every state and edge case drawn, like the AI screening flow I designed end to end.",
    proof: ["UX", "UI", "Interaction design", "Components", "Tokens", "WCAG", "Figma"],
  },
  {
    word: "Prototype",
    title: "Prototype and experiment",
    statement: ["Real ", "prototypes", ", often AI-assisted, in front of users early."],
    line: "Interactive mockups and coded prototypes to test ideas before they’re built: generative AI, smart sorting and dynamic maps for EY Canada; Claude Code prototypes at ClearCompany.",
    proof: ["Rapid prototyping", "AI prototyping", "Prompt engineering", "User testing", "Claude", "Cursor"],
  },
  {
    word: "Build",
    title: "Build and refine",
    statement: ["I ", "build", " in code, alongside developers."],
    line: "React, HTML and CSS, handed off as reviewable pull requests, then refined with the team. From an expandable FAQ at Winderon to the prototypes I ship today.",
    proof: ["React", "HTML", "CSS", "Storybook", "Pull requests", "VS Code", "Cross-functional"],
  },
];

/** Where the labelled tiles sit in a step's 5 × 3 grid (cell numbers, row by row), clear of the big
 * word across the middle row's centre */
export const TILE_SLOTS = [0, 4, 2, 10, 14, 12, 5, 9] as const;
