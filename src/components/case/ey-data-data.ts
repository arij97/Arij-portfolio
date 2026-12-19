// The EY Canada Data Modernization Platform case study (/work/ey-data-modernization). Every fact comes
// from Arij's "GenAI architecture" FigJam board (user flows for the manager and the developer, and the
// wireframes of the manager's screens, drawn with sample data) and from her CV (UI/UX consultant at
// EY Canada, April to September 2024). The screenshots in public/work/ey-data-modernization/ are
// rendered from the board. [DRAFT COPY] for Arij to review. [OPEN: EY Canada] what the user analysis and
// testing found, who she worked with, and the results are still to come. Nothing here is invented research.
// Confidential client work: nothing but the board's own sample data is shown.

export type Screen = { title: string; caption: string; src: string; alt: string; w: number; h: number };

export const EY_DATA = {
  number: "005",
  title: "Data Modernization Platform",
  tagline: "Modernizing code with an LLM.",
  intro:
    "A web platform where teams move old analytics code (SAS) to a modern data platform (Snowflake Snowpark): see what is there, judge how hard each piece is, convert it with a large language model, and test the result.",
  tags: ["GenAI", "Data", "Enterprise UX"],
  meta: [
    ["Role", "UI/UX consultant, EY Canada"],
    ["Timeline", "April to September 2024"],
    ["Platform", "Responsive web app, three roles"],
    ["Made with", "Figma and FigJam · flows, wireframes, interactive mockups"],
  ] as const,
  figures: [
    ["3", "roles, each with their own flow: manager, developer, QA"],
    ["8", "areas, from the overview to the QA workbench"],
    ["2", "kinds of thing mapped: scripts and tables"],
  ] as const,

  problem: {
    heading: "Old code is slow to move, and hard to see all at once",
    statement:
      "Moving analytics code from SAS to Snowflake means many scripts, tables and security rules that depend on each other. A manager needs to know what is there and how hard each piece is. A developer needs to convert and test one piece at a time. QA needs to check what comes out.",
    hmw: [
      "show a whole migration on one screen, before anyone opens a file?",
      "say how hard each piece is in words, not only in colour?",
      "let a developer convert, check dependencies and test in one place?",
      "make the LLM's work something people can follow and trust?",
    ],
  },

  research: {
    heading: "Three roles, three flows",
    note: "[OPEN: EY Canada] research. The user analysis and testing behind this work are not in the board I worked from, so none of it is claimed here. This is a map of what each role does in the platform.",
    cols: ["Role", "Its job", "What the screens give it"] as const,
    rows: [
      ["Manager", "Set up projects and people, then watch the work", "An overview of projects; manage projects, users, tasks and assets; run an assessment and read its dashboard"],
      ["Developer", "Convert and test one piece at a time", "A workbench: choose a flow, convert, look at dependencies, and see the target and unit tests filled with results"],
      ["QA", "Check what the conversion produced", "A QA workbench [OPEN: EY Canada] its screens are still to add"],
    ] as const,
  },

  decisions: {
    heading: "Decisions that make a big migration readable",
    cols: ["Area", "Decision", "Why"] as const,
    rows: [
      ["Overview", "A card for each project: description, dates, source and target, client manager and team, with Manage and Search above", "One look tells you which migrations exist and where each stands"],
      ["Complexity", "Every asset is Simple, Medium or Complex, in a word and a colour", "Effort is visible before anyone starts, and the word works without colour"],
      ["Dashboard", "The counts first (security rules, tables, scripts), then the stats, then the detail", "Summary before detail, the way a manager reads"],
      ["Similarity", "A matrix of how alike the scripts are, shaded from none to identical", "Scripts that resemble each other can be converted the same way"],
      ["Tasks", "A table with priority, status (in progress, completed, outstanding), stage (validate, convert, test, deploy) and outcome (success, error)", "The state of every conversion in one place, with the status always in words"],
      ["Dependencies", "A map of scripts and tables joined by arrows, with a legend", "You can see what breaks if you change one piece"],
      ["Roles", "Separate flows for the manager, the developer and QA", "Each person sees what their job needs and nothing else"],
    ] as const,
    a11y: [
      "Status, complexity and outcome are written as words as well as coloured",
      "The dependency map has a legend, and scripts and tables differ by colour and by their letter (S and T)",
      "Tables have real column headings, with sorting marked on the columns that have it",
      "Targets and states keep the same names on every screen",
    ],
    next: [
      "Add the QA workbench screens",
      "Test the small grey labels on the project cards for contrast",
      "Give the dependency map a table version for people who cannot read a graph",
      "Add the results once the platform has users",
    ],
  },

  screens: [
    { title: "Overview", caption: "A card for each project, with its source and target, its dates and its team.", src: "/work/ey-data-modernization/overview.jpg", alt: "The Gen AI Data modernization overview: a welcome panel and project cards such as HR Upgrade Project, each with a description, dates, source SAS, target Snowflake and a team", w: 767, h: 480 },
    { title: "Assessment dashboard", caption: "The counts first, then the stats, the similarity matrix and the assets.", src: "/work/ey-data-modernization/dashboard.jpg", alt: "The assessment dashboard: counts of security rules, tables and scripts, donut charts of simple, medium and complex code, a similarity matrix and a list of assets", w: 1253, h: 780 },
    { title: "Task list", caption: "Every conversion with its priority, status, stage and outcome.", src: "/work/ey-data-modernization/tasks.jpg", alt: "A task list table with an id, name, priority, status, stage, dependencies and outcome for each task, and an Assign to button", w: 871, h: 544 },
    { title: "Dependency map", caption: "Scripts and tables joined by arrows, so you can see what depends on what.", src: "/work/ey-data-modernization/map.jpg", alt: "A map of blue script nodes S1 to S9 and purple table nodes T1 to T9 joined by arrows, with a legend for script, table and security rule", w: 1103, h: 613 },
    { title: "The manager's flow", caption: "From sign in to projects, users, tasks, assets, and the assessment and its dashboard.", src: "/work/ey-data-modernization/flow.jpg", alt: "A user flow chart starting at sign in and branching to the overview, with manage projects, manage users, manage tasks and manage assets, and to the assessment, with its execution and dashboard", w: 2400, h: 948 },
  ] as readonly Screen[],
};
