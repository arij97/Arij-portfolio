// Recommendations from Arij's LinkedIn profile, quoted word for word (December 2026).
// `pull` is one sentence lifted from the text, shown big. [DRAFT COPY] for Arij to choose.
// Relationship lines paraphrase what LinkedIn shows. [DRAFT COPY]
// No LinkedIn photos (not ours to reuse): initials instead.

export type Recommendation = {
  name: string;
  initials: string;
  role: string;
  relationship: string;
  pull: string;
  text: readonly string[];
};

export const RECOMMENDATIONS: readonly Recommendation[] = [
  {
    name: "Melissa Leffler",
    initials: "ML",
    role: "Engineering Leader",
    relationship: "Senior to Arij at ClearCo",
    pull: "Arij is a rare combination of high-craft UX designer and generous, dependable teammate.",
    text: [
      "Arij is a rare combination of high-craft UX designer and generous, dependable teammate. During her year-plus at ClearCo, she leaned on her prior experience to tackle some of our most foundational needs—most notably architecting the color tokens that became the backbone of our design system and stepping in to lead the recruiting UX. She brought immense skill, positive energy, and a collaborative spirit to the team every day. She would be an asset to any design organization!",
    ],
  },
  {
    name: "Marcelo Paiva",
    initials: "MP",
    role: "AI Designer, Engineer, Leader",
    relationship: "Arij's direct manager",
    pull: "Arij is a talented, forward-thinking designer who combines creativity, intellectual curiosity, and a genuine passion for innovation.",
    text: [
      "Arij is a talented, forward-thinking designer who combines creativity, intellectual curiosity, and a genuine passion for innovation.",
      "At ClearCo, she embraced our AI-driven design transformation, adopting new technologies and workflows while expanding her capabilities beyond traditional UX design. Her adaptability, collaborative spirit, and commitment to continuous learning made her a valuable contributor to our team.",
      "Beyond her design talent, Arij brings positive energy, dedication, and a genuine desire to make a difference.",
      "I would work with Arij again without hesitation and highly recommend her to any organization looking for a creative, adaptable designer who embraces the future of product development.",
    ],
  },
  {
    name: "Ksontini Mohamed Elyes",
    initials: "KE",
    role: "Senior Product Manager · B2B SaaS",
    relationship: "Arij's direct manager",
    pull: "She’s a strong design thinker who takes time to understand the problem, the user, and the broader product goals before moving into solutions.",
    text: [
      "I had the pleasure of working with Arij, and I was consistently impressed by her product design skills and the thought she brought to each project. She’s a strong design thinker who takes time to understand the problem, the user, and the broader product goals before moving into solutions. She asks thoughtful questions, explores options, and turns what she learns into clear, considered design work.",
      "Arij is also fluent with AI tools and knows how to use them thoughtfully in her workflow, from exploring ideas to speeding up research and iteration, while keeping good design judgment at the center. She’s collaborative, curious, and open to feedback, which makes her a valuable partner across design, product, and engineering.",
    ],
  },
  {
    name: "Yessmine Trabelsi",
    initials: "YT",
    role: "UX/UI & Graphic Designer",
    relationship: "Worked with Arij on the same team at EY",
    pull: "She is a talented and dedicated UX professional with a strong user-centered mindset, great attention to detail, and a creative approach to problem-solving.",
    text: [
      "I had the pleasure of working with Arij at EY, and I truly appreciated our collaboration. She is a talented and dedicated UX professional with a strong user-centered mindset, great attention to detail, and a creative approach to problem-solving. She is also a supportive teammate with a positive attitude and great communication skills. I highly recommend her and wish her all the best in her future endeavors!",
    ],
  },
  {
    name: "Feriel Ben Chedly",
    initials: "FB",
    role: "Senior UX/UI Designer",
    relationship: "Worked with Arij on the same team at EY",
    pull: "I worked with Arij at EY, and she was a fantastic colleague and collaborator.",
    text: [
      "I worked with Arij at EY, and she was a fantastic colleague and collaborator. She was always willing to help and find practical solutions to the challenges we faced even when project constraints made things difficult.",
      "She is technically skilled, and a strong communicator. She’s someone I could rely on whenever I had a question, and she worked especially well with international teams across different backgrounds and roles, including developers, QA, and business analysts.",
      "A plus point is she’s curious about new technologies and great at finding fresh ways to use existing tools to make work easier.",
      "I would really recommend her!",
    ],
  },
  {
    name: "Badreddine Aniba",
    initials: "BA",
    role: "Product Designer · Design Systems @ ClearCompany",
    relationship: "Worked with Arij on the same team at ClearCompany",
    pull: "She has a great ability to approach challenges with fresh ideas while keeping a strong focus on the quality of her work.",
    text: [
      "I had the pleasure of working with Arij and really appreciated her creativity and attention to detail. She has a great ability to approach challenges with fresh ideas while keeping a strong focus on the quality of her work.",
      "She is thoughtful in her approach, detail-oriented, and always brings a creative perspective to the table. Her dedication and ability to turn ideas into well-considered design solutions make her a valuable person to work with.",
      "It was a pleasure collaborating with her, and I highly recommend her to any team looking for a talented and creative design professional.",
    ],
  },
];
