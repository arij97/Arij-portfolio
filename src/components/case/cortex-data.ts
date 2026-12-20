// The Cortex case study (/work/cortex). Words from Arij's Cortex prototype and her project copy
// (work/projects.ts). [DRAFT COPY] for Arij to review: the summary, role, the problem's second
// paragraph, every tool's body, the "why it matters" lines and the note on what isn't shown.
// Screenshots (public/work/cortex/) show only Cortex's own example content: the screens built on
// real client tickets (Tasks, PRDs, Gherkin, Projects) are described, not shown.

export type Shot = { src: string; alt: string };

export type Tool = {
  name: string;
  eyebrow: string;
  body: string;
  points: readonly string[];
  shot?: Shot;
};

export const CORTEX = {
  number: "002",
  title: "KORA · Cortex",
  tagline: "A UX workspace that thinks like a brain.",
  tags: ["AI product", "Neuroscience", "Accessibility"],
  meta: [
    ["Role", "Product designer and design engineer: concept, UX, build"],
    ["Type", "Concept and working prototype"],
    ["Focus", "Attention, cognitive load, accessibility"],
  ] as const,
  hero: {
    src: "/work/cortex/lens.webp",
    alt: "Cortex's Neuro Lens scoring a sample screen: a cog-fit of 64, with attention, contrast, hierarchy and memory bars and ranked findings",
  },
  problem: [
    "Turning a product idea into buildable work means hopping between PRDs, stories, tickets, handoffs and wireframes, and losing context at every step.",
    "What drops out is the reason behind each decision: the persona a requirement serves, why one action is primary, the edge case someone already spotted. And accessibility tends to arrive last, as a checklist.",
  ],
  thesis: {
    quote: "Design should be judged the way a brain actually perceives it: what grabs attention, how much it has to hold in memory, whether the hierarchy reads instantly.",
    body: "Brought PM and UX practice together with neuroscience principles (attention, cognitive load, memory) and accessibility, to define what each artifact needs to carry.",
    shot: {
      src: "/work/cortex/welcome.webp",
      alt: "Cortex's welcome: \"Welcome to Cortex\", explaining that design should be judged the way a brain perceives it",
    },
  },
  tools: [
    {
      name: "Discovery",
      eyebrow: "Where every project starts",
      body: "The UX groundwork laid out along the five design-thinking stages: empathize, define, ideate, prototype, test. Each stage hands off to the spec tools.",
      points: [
        "Personas with goals and frustrations, and an empathy map",
        "A \"How might we…\" and a problem statement framed around attention and decision cost",
        "An idea board: diverge first, then converge on low effort, high impact",
      ],
      shot: {
        src: "/work/cortex/discovery.webp",
        alt: "Cortex Discovery: the five design-thinking stages and two personas, Priya the rushed newcomer and Dev the power admin",
      },
    },
    {
      name: "The Neuro Lens",
      eyebrow: "Signature tool",
      body: "Paste HTML and CSS and Cortex reads it the way the visual cortex does: saliency first, meaning second. Accessibility, framed by how people actually perceive.",
      points: [
        "A cog-fit score blending attention, salience and contrast, visual hierarchy and working-memory load",
        "Findings ranked by perceptual cost, such as too many equal-weight choices (Hick's Law) or text under WCAG 4.5:1",
        "Parses locally: nothing leaves the browser",
      ],
      shot: {
        src: "/work/cortex/lens.webp",
        alt: "The Neuro Lens: sample markup on the left, a cog-fit of 64 and ranked findings on the right",
      },
    },
    {
      name: "User flows",
      eyebrow: "Journey mapping",
      body: "Type the steps, get a flow. Decision points are flagged amber: every branch is one more thing the brain has to hold.",
      points: [
        "Entry, steps, decisions and exit, drawn from plain text",
        "A cognitive-load note: each added decision roughly multiplies perceived effort",
      ],
      shot: {
        src: "/work/cortex/flows.webp",
        alt: "Cortex User flows: five steps from landing on the homepage to the dashboard, with one decision flagged amber",
      },
    },
    {
      name: "PRDs and Gherkin",
      eyebrow: "Spec and story",
      body: "PRDs built from tickets that carry a suggested design, with the user story, requirements and design intent in one place and linked back to the ticket. Gherkin drafted from a ticket's story and acceptance criteria, including the perception edge cases people forget.",
      points: [
        "One source for story, requirements and design intent",
        "Given / When / Then with the edge cases written in",
      ],
    },
  ] satisfies Tool[],
  outcome:
    "Cortex takes a PRD all the way to Gherkin stories, Jira tickets, dev handoffs, assets and low-fidelity wireframes, accessible and grounded in neuroscience from the start.",
  note: "The ticket-driven screens run on real client work, so they're described here rather than shown.",
} as const;
