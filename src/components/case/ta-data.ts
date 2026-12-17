// The Talent Acquisition case study (/work/talent-acquisition): Arij's research, brainstorming and
// AI-screening design for ClearCompany's hiring product. From her "TA Workflows & AI" write-up,
// with everything internal left out: no customer or tenant names, no internal tool, preference or
// feature-flag names, no unreleased roadmap modules, no PRD numbers, no internal prototype list.
// [DRAFT COPY] for Arij to review: all of it.

export const TA = {
  number: "001",
  title: "ClearCompany · Talent Acquisition",
  tagline: "Rethinking the recruiter's workflow, with AI as a coworker.",
  tags: ["Research", "AI product", "Enterprise UX"],
  meta: [
    ["Role", "UX designer: research, workflow mapping, concepts and prototypes"],
    ["Type", "Hiring product (applicant tracking), in-house"],
    ["Focus", "Recruiter throughput, AI screening, governance"],
  ] as const,
  problem: [
    "Recruiters live in the hiring tool for hours a day, moving hundreds of applicants through the same loop: source, apply, screen, interview, offer, background check, hire.",
    "That makes it a power-user problem, not a first-visit one. The questions are throughput and control: how many candidates can someone move well in a day, and who is allowed to decide what.",
  ],
  research: {
    quote: "Design for the person who's in the tool all day: fewer clicks per candidate, and no decision taken away from them.",
    body: "I took the recruiter's workflow apart stage by stage, mapped where time and attention go at each one, and looked for where AI could take on the routine work without taking the decision.",
  },
  /** The hiring loop, and the AI touchpoint brainstormed for each stage */
  pipeline: [
    { stage: "Source & attract", work: "Requisitions, the career site", ai: "Match candidates to open roles" },
    { stage: "Apply & screen", work: "Applications, grading", ai: "An AI interviewer that scores and summarizes" },
    { stage: "Interview", work: "Scheduling, interview panels", ai: "A scheduling assistant" },
    { stage: "Offer", work: "Offer letters, approvals", ai: "Automations for the routine steps" },
    { stage: "Background check", work: "Orders and exceptions", ai: "Routine orders handled, with a log of every AI action" },
    { stage: "Hire & onboard", work: "Paperwork, first-day tasks", ai: "Setup suggestions" },
  ],
  screening: {
    body: "The deepest piece: an AI interviewer that screens applicants and hands the recruiter a score and a summary, set up inside the job's own requisition.",
    rules: [
      { name: "Rules", text: "When candidates are screened: every new applicant, by application grade, or at a workflow stage, and where they move once results are in." },
      { name: "Questions", text: "What the AI asks: reorderable and editable, or drafted from the job description. Questions for this job, not a generic script." },
      { name: "Outreach", text: "The invitation the candidate receives, and how often they're reminded." },
    ],
    send: ["One candidate, from their profile", "In bulk, from the candidate list", "Automatically, when a candidate matches a rule"],
    states: ["Not screened", "Invited", "Completed", "Expired", "Not delivered"],
    edges: [
      { name: "No online application", text: "Nothing to grade and no answers to draw questions from, so those options turn off, with the reason." },
      { name: "Empty job description", text: "The AI can't draft questions, so asking it to explains why instead of failing silently." },
      { name: "Incomplete setup", text: "Missing stage, email or questions are flagged where they are, and saving waits until they're fixed." },
    ],
  },
  principle: {
    title: "The AI prepares, the person decides.",
    body: "The AI drafts the questions, runs the interview and writes the summary. The recruiter approves the setup, reads the score and moves the candidate. No AI action finishes a hiring decision, and the AI's colour stays on small edges, never a loud surface.",
  },
  /** How the work was made: AI-assisted prototyping, from requirement to reviewable code */
  method: [
    { step: "Map", text: "Each requirement broken into screens and states before anything is built." },
    { step: "Prototype", text: "Built with Claude Code on the real component library, inventing no UI." },
    { step: "Every state", text: "Each state reachable by link, so reviewers land straight on the one they need." },
    { step: "Review", text: "Checked for tokens, accessibility, components and copy before it ships." },
    { step: "Hand off", text: "Shipped as a pull request engineering can read, run and build from." },
  ],
  outcome:
    "The recruiter's loop mapped end to end, with AI that prepares the work and a person who always makes the hiring call.",
  note: "This was in-house product work, so screens and internal details aren't shown; the diagrams here are redrawn.",
} as const;
