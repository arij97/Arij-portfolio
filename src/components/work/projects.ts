// Selected work, most to least important (agreed order): the three featured cases (TA, Cortex,
// AI-RE), then Avidia, EY Canada, EY Luxembourg and Deraya. Copy from Arij's previous site and CV.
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
    // [DRAFT COPY] from Arij's AI-RE case study canvas. [OPEN: AI-RE] role, timeline and results.
    title: "AI-RE · Real estate workspace",
    short: "AI-RE",
    tag: "Product redesign · AI assistant · Accessibility",
    weight: "featured",
    blur: "Project directors juggle permits, budgets and contractors across several tools. The MVP gathered them in one place, but every screen asked for equal attention, so the urgent things were easy to miss.",
    explore: "Audited the MVP, built three proto-personas and mapped a permit renewal end to end to find where urgent work got lost and why the assistant's answers were hard to trust.",
    focus: "A calmer workspace: what needs attention first, assistant answers that cite their documents and turn into tasks, status in words not colour, and WCAG 2.2 AA across 16 screens.",
    shot: {
      src: "/work/ai-re/dashboard.jpg",
      alt: "AI-RE's redesigned dashboard: key figures, a projects table with status as a dot and a word, and the tasks due soon",
    },
    page: "/work/ai-re",
  },
  {
    // [DRAFT COPY] from Arij's Avidia canvas. [OPEN: Avidia] role, timeline and outcome.
    title: "Avidia · HR mobile app",
    short: "HR",
    tag: "Mobile UX · HR self-service · Accessibility",
    weight: "medium",
    blur: "The employee app worked, but it was hard to read, hard to tap and easy to get wrong: light text on gradients, tiny targets, status in colour alone, payroll figures that didn't add up.",
    explore: "Audited more than 30 screens against WCAG 2.2 AA and usability heuristics, and walked the leave request step by step to find where people stalled.",
    focus: "Leave, approvals and pay in fewer steps: one “Request leave” button, errors that suggest the fix, net pay that adds up, and every screen at WCAG 2.2 AA with 44 px targets.",
    shot: {
      src: "/work/avidia/cover.jpg",
      alt: "Three of Avidia's redesigned phone screens: home with leave balances, a leave request catching a wrong time, and payroll with net pay and how it adds up",
    },
    page: "/work/avidia",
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
