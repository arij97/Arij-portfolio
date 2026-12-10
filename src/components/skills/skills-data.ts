// Skills, organised by capability (Arij's areas and skills). Proof lines are [DRAFT COPY],
// drawn from Arij's CV and Arij's own site copy (prompt-to-prototype, Granola, vibe coding).
// Prompt Engineering: confirmed by Arij (not on the CV).

export type Area = {
  title: string;
  skills: readonly string[];
  /** Where it shows up in Arij's work */
  proof: string;
};

export const AREAS: readonly Area[] = [
  {
    title: "Product Design",
    skills: ["UX", "UI", "Interaction Design", "UX Research"],
    proof: "User research, personas, rapid prototyping and testing: the exploration that turns ambiguity into decisions.",
  },
  {
    title: "Design Systems",
    skills: ["Components", "Accessibility", "Design Tokens"],
    proof: "Foundations, components and tokens with Figma variables + Style Dictionary, documented and wired up in Storybook with engineering.",
  },
  {
    title: "Design Engineering",
    skills: ["HTML", "CSS", "React", "Prototyping"],
    proof: "Responsive, accessible interfaces in HTML, CSS and React, built to WCAG standards, not just to look good in a frame.",
  },
  {
    title: "AI & Innovation",
    skills: ["AI-assisted workflows", "AI prototyping", "Prompt Engineering"],
    proof: "Prompt to prototype: vibe coding to prototype fast and validate before committing. KORA · Cortex, and generative AI at EY Canada.",
  },
  {
    title: "Collaboration",
    skills: ["Product Thinking", "Cross-functional Collaboration"],
    proof: "Coordinating multidisciplinary teams and leading workshops at Cimpress",
  },
];

// Daily toolkit: the tools, made obvious. AI tools lead, each with what Arij uses it for
// (Arij's own words). The rest are from the CV.
export type Tool = { name: string; use: string };

export const AI_TOOLS: readonly Tool[] = [
  { name: "Claude", use: "Design + code reasoning" },
  { name: "Cursor", use: "Building" },
  { name: "Granola", use: "Research synthesis" },
  { name: "Vibe coding", use: "Prototype fast, validate before committing" },
];

export const TOOLS: readonly string[] = [
  "Figma",
  "Style Dictionary",
  "Storybook",
  "React",
  "HTML / CSS",
  "VS Code",
  "Miro",
  "Balsamiq",
  "Sketch",
  "Zeplin",
  "Adobe Illustrator & Photoshop",
];
