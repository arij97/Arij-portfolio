// The Winderon case study (/work/winderon). Every fact comes from the Winderon website artifact
// (claude.ai artifact "WINDERON website") read section by section; the screenshots in
// public/work/winderon/ are rendered from it at 1440 px wide. [DRAFT COPY] for Arij to review.
// [OPEN: Winderon] her role on this site, the timeline, the research she ran and the results are
// still to come. Nothing here is invented research: where there is none, it says so.

export type Screen = { title: string; caption: string; src: string; alt: string; h: number };

export const WINDERON = {
  number: "007",
  title: "Winderon",
  tagline: "A bespoke website for a London software agency.",
  intro:
    "WINDERON builds web, mobile and desktop software. The website explains a broad offer on one page, shows how the work runs and what it costs, and lets a visitor ask for an estimate in five short steps.",
  tags: ["Website", "UX/UI", "Prototyping"],
  meta: [
    ["Role", "[OPEN: your role on this site]"],
    ["Timeline", "[OPEN: timeline]"],
    ["Platform", "Responsive website, two views"],
    ["Look", "Light blue and navy · Plus Jakarta Sans · DM Sans"],
  ] as const,
  figures: [
    ["10", "sections on one page, from hero to contact"],
    ["5", "steps in the estimator, one question each"],
    ["3", "pricing plans, with the prices shown up front"],
  ] as const,

  problem: {
    heading: "A lot to explain, and a price people want early",
    statement:
      "The agency does web, mobile and desktop development, UI/UX design and maintenance. That is a lot for one page, and a visitor has three questions before they write: what do you do, how do you work, and roughly what will it cost?",
    hmw: [
      "explain five services without a wall of text?",
      "show the delivery process as a path, not a paragraph?",
      "let a visitor judge the cost before a call?",
      "make the technology list something you search, not a row of logos?",
    ],
  },

  research: {
    heading: "What the page had to say, section by section",
    note: "[OPEN: Winderon] research. Client interviews, a competitor review or analytics are not in the source I worked from, so none are claimed here. This audit is of the content the site carries.",
    rows: [
      ["Hero", "Say what and where, then offer two ways in", "A badge, one headline, two actions (Explore services, Estimate with AI) and a strip of the four service areas"],
      ["Services", "Name the five things they do", "Five cards, each with an icon and two lines: web, mobile, desktop, maintenance, UI/UX"],
      ["Process", "Show how the work runs", "Six numbered steps on a vertical line, alternating sides; one column on a phone"],
      ["Technology", "Show the tools without a logo wall", "Six tabs by layer (front end, back end, desktop, database, cloud, mobile) and a link to a searchable page"],
      ["Case study", "Show one build coming together", "Four cards (challenge, approach, stack, outcome), labelled as a sample project"],
      ["Costs", "Say where the money goes", "A donut: development 63%, project management 15%, quality assurance 15%, UI/UX 7%"],
      ["Pricing", "Put the prices in the open", "Three plans, from £4,000 to £6,000 a month up to £18,000 and over; the middle one raised and marked Most popular"],
      ["Estimator", "Turn interest into a request", "A five-step wizard that opens with the project type; it says the demo sends nothing"],
      ["FAQ", "Answer the doubts before they are asked", "Five questions as an accordion"],
      ["Contact", "Make the next step easy", "Three promises, and a form with name, email and message"],
    ] as const,
  },

  decisions: {
    heading: "Decisions that let a long page stay easy",
    rows: [
      ["Pricing", "Three plans with real ranges, the middle one raised", "Visitors judge fit before they call, and the popular plan is easy to find"],
      ["Estimator", "Five short steps, one question each, progress dots, Next waits for an answer", "A long form puts people off; a short path feels like a conversation"],
      ["Process", "A numbered line, six steps, alternating sides", "Order is the information, so the layout shows order"],
      ["Technology", "Tabs by layer on the page, a search with filters on its own page", "A quick look for most people, the full detail for those who search"],
      ["Components", "Sharp 10 px cards, 8 px buttons, one blue for actions", "The same few pieces everywhere, so the page reads as one thing"],
      ["Look", "Light blue and navy with soft cyan glows on a faint grid", "Calm and technical, with the glow as the only decoration"],
      ["Honesty", "The sample case study and the demo form say what they are", "No invented client, and no promise that a message was sent"],
    ] as const,
    a11y: [
      "A visible two-pixel blue focus ring on every control",
      "Real labels on every form field, and the estimator's options are real checkboxes and radios",
      "Tabs, the accordion and the search filters announce their state (selected, expanded, pressed)",
      "The search's result count is announced as it changes, and an empty search explains itself",
      "Animations and transitions switch off for people who ask for reduced motion",
      "Navy text on the near-white page reads at more than 10:1, and the grey text at about 5.3:1",
    ],
    next: [
      "Swap the sample case study for a real client story",
      "Add a menu on phones: below 860 px the page links are hidden and only the estimate button is left",
      "Darken the blue used for small labels: it reads at about 4.1:1 on the pale page, under the 4.5:1 AA asks for",
      "Connect the contact form and the estimator to a real inbox",
      "Add the French version the language menu already hints at",
    ],
  },

  screens: [
    { title: "Hero", caption: "A badge, one headline and two ways in, with the four service areas underneath.", src: "/work/winderon/hero.webp", alt: "Winderon's hero: Bespoke software development in London, with Explore services and Estimate with AI, and the four areas Web, Mobile, Desktop and UX/UI", h: 1000 },
    { title: "Services", caption: "Five cards for five services, each with an icon and two lines.", src: "/work/winderon/services.webp", alt: "Winderon's services section: five cards for web development, mobile development, desktop, maintenance and UI/UX", h: 900 },
    { title: "Process", caption: "Six steps on a numbered line, alternating sides.", src: "/work/winderon/process.webp", alt: "Winderon's process: a vertical numbered line with steps for research and plan, product design, development and quality assurance", h: 900 },
    { title: "Technology", caption: "Tabs by layer, with the tools as chips.", src: "/work/winderon/technology.webp", alt: "Winderon's technology section: tabs for front end, back end, desktop, database, cloud and mobile, with a panel of back-end tools", h: 900 },
    { title: "Pricing", caption: "Three plans, the middle one raised and marked Most popular.", src: "/work/winderon/pricing.webp", alt: "Winderon's pricing: three plans, small, medium and large project, with monthly price ranges and a feature list each", h: 900 },
    { title: "Estimator", caption: "The first of five steps: the project type, one question at a time.", src: "/work/winderon/estimator.webp", alt: "Winderon's estimator: step one of five, project type selection, with a blue panel beside five options", h: 780 },
    { title: "Technology search", caption: "A second page where you search the stack and filter by layer.", src: "/work/winderon/search.webp", alt: "Winderon's technology page: a search field, filter pills for each layer and the front-end tools listed below", h: 1000 },
    { title: "FAQ", caption: "Five questions, each opens in place.", src: "/work/winderon/faq.webp", alt: "Winderon's FAQ: five questions in an accordion with a plus on each", h: 900 },
  ] as readonly Screen[],
};
