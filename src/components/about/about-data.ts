// About me. Facts only from Arij's CV and site. Never the age or phone number.
// Bio and headline are [DRAFT COPY] for Arij to review. **bold** marks key phrases.

export const ABOUT_HEADLINE = { before: "Design with", accent: "clarity." };

export const BIO: readonly string[] = [
  "I’m **Arij Ben Hammadi**, a Design Engineer at **ClearCompany**, bridging design, code and AI to turn complexity into clarity.",
  "I build and maintain ClearCompany’s **design system**: foundations, components and tokens, shipped with developers in **Storybook**, with Figma variables and Style Dictionary.",
  "Before that I was a UI/UX consultant at **EY** in Luxembourg and Canada, redesigned **Deraya Libya**’s website, spent five years at **Cimpress** bringing user-centred design to multidisciplinary teams, and built React components at Winderon.",
  "I design with empathy and an eye for detail, prototype fast with AI, and work in **French, English and Arabic**.",
];

export const STATS: readonly { value: number; suffix: string; label: string }[] = [
  { value: 7, suffix: "+", label: "Years in design" }, // since 2019 (CV)
  { value: 6, suffix: "", label: "Teams worked with" }, // the "Worked with" strip
  { value: 3, suffix: "", label: "Languages" }, // French, English, Arabic
];

export const PORTRAIT = {
  src: "/about/arij-ben-hammadi.jpg",
  alt: "Arij Ben Hammadi smiling, arms crossed, in a bright studio",
  width: 1240,
  height: 1610,
};

/** Text on the rotating stamp (repeats around the circle) */
export const STAMP = "Design engineer · Blur to focus · ";
