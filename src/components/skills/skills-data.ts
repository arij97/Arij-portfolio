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
    skills: ["UX", "UI", "Interaction design", "UX research"],
    proof: "User research, personas, rapid prototyping and testing: the exploration that turns ambiguity into decisions.",
  },
  {
    title: "Design Systems",
    skills: ["Components", "Accessibility", "Design tokens"],
    proof: "Foundations, components and tokens with Figma variables + Style Dictionary, documented and wired up in Storybook with engineering.",
  },
  {
    title: "Design Engineering",
    skills: ["HTML", "CSS", "React", "Prototyping"],
    proof: "Responsive, accessible interfaces in HTML, CSS and React, built to WCAG standards, not just to look good in a frame.",
  },
  {
    title: "AI & Innovation",
    skills: ["AI-assisted workflows", "AI prototyping", "Prompt engineering"],
    proof: "Prompt to prototype: vibe coding to prototype fast and validate before committing. KORA · Cortex, and generative AI at EY Canada.",
  },
  {
    title: "Collaboration",
    skills: ["Product thinking", "Cross-functional collaboration"],
    proof: "Coordinating multidisciplinary teams and leading workshops at Cimpress.",
  },
];

// Daily toolkit: the tools, made obvious, as a yard of boxes (AI tools, Design, Build,
// Collaborate). AI tools say what Arij uses them for: Claude, Cursor, Granola and Vibe coding in
// Arij's own words; the newer ones (Claude Code, Codex, Antigravity, Grok) are [DRAFT COPY].

/** Logo keys from Simple Icons (CC0). Tools it has no logo for show their initials instead. */
export type LogoKey = "figma" | "sketch" | "react" | "html5" | "miro" | "claude" | "cursor";
export type Tool = { name: string; use: string; logo?: LogoKey; initials: string };
export type GroupTool = { name: string; logo?: LogoKey; initials: string };

export const AI_TOOLS: readonly Tool[] = [
  { name: "Claude", use: "Design + code reasoning", logo: "claude", initials: "Cl" },
  { name: "Claude Code", use: "Agentic coding in the terminal", logo: "claude", initials: "CC" },
  { name: "Cursor", use: "Building", logo: "cursor", initials: "Cu" },
  { name: "Codex", use: "Coding agent", initials: "Cx" },
  { name: "Antigravity", use: "Agent-first building", initials: "Ag" },
  { name: "Grok", use: "Quick research", initials: "Gk" },
  { name: "Granola", use: "Research synthesis", initials: "Gr" },
  { name: "Vibe coding", use: "Prototype fast, validate before committing", initials: "Vc" },
];

export const TOOL_GROUPS: readonly { label: string; tools: readonly GroupTool[] }[] = [
  {
    label: "Design",
    tools: [
      { name: "Figma", logo: "figma", initials: "Fi" },
      { name: "Sketch", logo: "sketch", initials: "Sk" },
      { name: "Balsamiq", initials: "Ba" },
      { name: "Adobe Illustrator & Photoshop", initials: "Ai" },
    ],
  },
  {
    label: "Build",
    tools: [
      { name: "React", logo: "react", initials: "Re" },
      { name: "HTML / CSS", logo: "html5", initials: "HC" },
    ],
  },
  {
    label: "Collaborate",
    tools: [
      { name: "Miro", logo: "miro", initials: "Mi" },
      { name: "Zeplin", initials: "Ze" },
      { name: "Claude Design", logo: "claude", initials: "CD" },
    ],
  },
];

/** Every non-AI tool, flat (the assistant's knowledge uses this) */
export const TOOLS: readonly string[] = TOOL_GROUPS.flatMap((g) => g.tools.map((t) => t.name));
