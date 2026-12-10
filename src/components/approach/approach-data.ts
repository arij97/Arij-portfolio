// Approach: how Arij works, in five steps. Step names are Arij's; lines and proof are
// [DRAFT COPY] drawn only from Arij's CV and site facts. Nothing invented.

export type Step = {
  title: string;
  line: string;
  /** Where this shows up in Arij's work (from the CV) */
  proof: readonly string[];
};

export const APPROACH_INTRO = "From a blurred problem to a working product, with AI in the loop.";

export const STEPS: readonly Step[] = [
  {
    title: "Understand the problem",
    line: "I start with people, not pixels: research and analysis to find what’s really in the way.",
    proof: ["Personas from in-depth research · Cimpress", "User analysis and testing · EY Canada"],
  },
  {
    title: "Explore possibilities",
    line: "Design-thinking methods and workshops to open up options before choosing one.",
    proof: ["Design thinking · EY Luxembourg", "Workshops · Cimpress", "Miro, Balsamiq"],
  },
  {
    title: "Design the experience",
    line: "Clear journeys and interfaces built on a system, accessible from the start.",
    proof: ["Design system: foundations, components, tokens · ClearCompany", "WCAG accessibility"],
  },
  {
    title: "Prototype and experiment",
    line: "Interactive prototypes, often AI-assisted, in front of users early.",
    proof: ["Rapid prototyping and user testing", "Interactive mockups · EY Canada", "Claude, Cursor"],
  },
  {
    title: "Build and refine",
    line: "I build in code alongside developers, then keep refining.",
    proof: ["React, HTML & CSS", "Storybook with developers", "Figma variables + Style Dictionary"],
  },
];
