// Selected work, most to least important (agreed order). Copy from Arij's previous site.
// featured = proves the "design + code" headline; medium = adds a new reason (AI, enterprise);
// compact = range.

export type Project = {
  title: string;
  /** Big word on the decorative preview */
  short: string;
  tag: string;
  weight: "featured" | "medium" | "compact";
  blur: string;
  explore: string;
  focus: string;
  /**
   * The project's screenshot. Put the file in public/work/ and add one line, for example:
   *   shot: { src: "/work/clearcompany.jpg", alt: "ClearCompany design system in Storybook" },
   * Until it's set, the card shows an animated placeholder.
   */
  shot?: { src: string; alt: string };
  /** The project's own case-study page, when it has one: View case zooms into it */
  page?: string;
};

export const PROJECTS: readonly Project[] = [
  {
    // [DRAFT COPY] for Arij to review. Research and AI-screening work; no internal details.
    title: "ClearCompany · Talent Acquisition",
    short: "Hiring",
    tag: "Research · AI product · Enterprise UX",
    weight: "featured",
    blur: "Recruiters spend hours a day in the hiring tool, moving hundreds of applicants through the same loop.",
    explore: "Mapped the recruiter's workflow stage by stage and brainstormed where AI could take the routine work, without taking the decision.",
    focus: "An AI screening flow that prepares a score and a summary, with every state and edge case designed, and the recruiter always making the call.",
    page: "/work/talent-acquisition",
  },
  {
    title: "ClearCompany · Design System",
    short: "System",
    tag: "Design systems · Design engineering",
    weight: "featured",
    blur: "Fragmented UI and inconsistent components across the product, slowing design and engineering.",
    explore: "Audited every surface and partnered with developers to see how components were really built.",
    focus: "One system (foundations, components and tokens) in Storybook, with Figma variables + Style Dictionary.",
  },
  {
    // [DRAFT COPY] for Arij to review
    title: "KORA · Cortex",
    short: "Cortex",
    tag: "AI product · Neuroscience · Accessibility",
    weight: "featured",
    blur: "Turning a product idea into buildable work means hopping between PRDs, stories, tickets, handoffs and wireframes, and losing context at every step.",
    explore: "Brought PM and UX practice together with neuroscience principles (attention, cognitive load, memory) and accessibility, to define what each artifact needs to carry.",
    focus: "Cortex takes a PRD all the way to Gherkin stories, Jira tickets, dev handoffs, assets and low-fidelity wireframes, accessible and grounded in neuroscience from the start.",
    shot: {
      src: "/work/cortex/lens.jpg",
      alt: "Cortex's Neuro Lens scoring a sample screen: a cog-fit of 64, with attention, contrast, hierarchy and memory bars and ranked findings",
    },
    page: "/work/cortex",
  },
  {
    title: "EY Canada · GenAI Data Modernization",
    short: "GenAI",
    tag: "GenAI · Data",
    weight: "medium",
    blur: "Dense, hard-to-act-on data tools where the signal was buried under the interface.",
    explore: "Interactive mockups, user analysis and testing to find what people needed to decide.",
    focus: "Generative AI, smart sorting and dynamic maps turned dashboards into tools people decide with.",
  },
  {
    title: "EY Luxembourg · Tax & Compliance",
    short: "Tax",
    tag: "Enterprise UX",
    weight: "medium",
    blur: "Tax filing and compliance flows that overwhelmed users with steps and jargon.",
    explore: "Applied design-thinking methods to map the journeys and find where people got stuck.",
    focus: "Streamlined journeys and a sharper interface, with real gains in efficiency and satisfaction.",
  },
  {
    title: "Deraya Libya · Website Redesign",
    short: "Web",
    tag: "Research · Redesign",
    weight: "compact",
    blur: "A site out of step with the organization's brand, structure and goals.",
    explore: "Led research into audiences and content, then restructured the information architecture.",
    focus: "A modernized interface with clearer navigation, accessibility and engagement, on-brand.",
  },
];

/** Where a case page's "All work" leads: back to its own sheet in the work list (#work-1, …) */
export function workAnchor(page: string): string {
  const i = PROJECTS.findIndex((p) => p.page === page);
  return i < 0 ? "/#work" : `/#work-${i + 1}`;
}
