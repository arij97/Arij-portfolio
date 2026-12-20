// The AI-RE case study (/work/ai-re). Every word comes from Arij's AI-RE case study canvas
// (claude.ai design canvas "AI-RE redesign", pages Screens and Case study). [DRAFT COPY] for Arij to
// review. [OPEN: AI-RE] her role, the timeline and the results are still to come. The screens in
// public/work/ai-re/ are rendered from the canvas's own screen files, at 1440 px wide.

/** h: the image's height in px when it isn't the usual 1000 */
export type Screen = { title: string; caption: string; src?: string; alt?: string; h?: number };

export const AI_RE = {
  number: "003",
  title: "AI-RE",
  tagline: "A calmer workspace for real estate development.",
  intro:
    "AI-RE helps developers run projects, tasks, documents and teams across their connected systems, with an assistant that answers questions straight from project files.",
  tags: ["Product redesign", "AI assistant", "Accessibility"],
  meta: [
    ["Role", "[OPEN: your role]"],
    ["Timeline", "[OPEN: timeline]"],
    ["Platform", "Responsive web app"],
    ["Stack", "Figma · shadcn/ui · Inter"],
  ] as const,
  figures: [
    ["16", "screens redesigned, from sign-in to reports"],
    ["AA", "WCAG 2.2 baseline across every screen"],
    ["2", "shared components drive the whole app shell"],
  ] as const,

  problem: {
    heading: "The MVP worked, but it was loud where it should be quiet",
    statement:
      "Project directors juggle permits, budgets and contractors across several tools. The MVP gathered them in one place, but every screen asked for equal attention, so the urgent things (an expiring permit, an overdue approval) were easy to miss.",
    hmw: [
      "show what needs attention today, before anything else?",
      "let people trust the assistant’s answers enough to act on them?",
      "make the product usable for everyone on a site team, including keyboard and screen-reader users?",
    ],
  },
  findings: [
    { title: "No clear priority on the dashboard", body: "Projects, assistant, stats, tasks and reminders all had equal weight.", severity: "High" },
    { title: "Status shown by colour alone", body: "Green, orange and red text with no icon or shape: unreadable for colour-blind users.", severity: "High" },
    { title: "Brand panel crowded the forms", body: "A full-bleed purple panel took half of every sign-in screen; the form sat in a small card.", severity: "Medium" },
    { title: "Onboarding as reading, not doing", body: "Three text “modules” before reaching anything useful.", severity: "Medium" },
    { title: "Assistant answers had no sources", body: "Nothing showed which document an answer came from, so it was hard to trust.", severity: "Medium" },
    { title: "Inconsistent modals and labels", body: "Different widths, button orders and faint grey input borders.", severity: "Low" },
  ],

  personas: {
    heading: "Three people, three very different days",
    note: "Proto-personas built from the product brief and the MVP’s flows. Next step: validate them with 5–8 interviews.",
    people: [
      {
        name: "Amira, 41",
        role: "Project director · Primary",
        quote: "I don’t need more data. I need to know what will bite me this week.",
        goals: ["Keep 12 projects on time and on budget", "Catch permit and contract deadlines early", "Report to investors without rebuilding slides"],
        frustrations: ["Information spread over email, drives and spreadsheets", "Finds risks only when someone escalates"],
        designed: "The dashboard’s “needs attention” view, the report builder.",
      },
      {
        name: "Youssef, 34",
        role: "Site manager · Secondary",
        quote: "I’m on site all day. If it takes five taps to find a drawing, I’ll just call someone.",
        goals: ["Find the latest drawing revision fast", "Close tasks and log progress from a phone", "Flag problems before they cost days"],
        frustrations: ["Works with gloves, glare and patchy signal", "Unsure which file version is current"],
        designed: "44px targets, responsive layouts, an assistant with sources.",
      },
      {
        name: "Leila, 56",
        role: "Investor · Occasional viewer",
        quote: "Just tell me if my money is safe and when I’ll see the keys.",
        goals: ["Understand progress at a glance", "See budget vs. plan without jargon"],
        frustrations: ["Long PDFs full of technical terms", "Uses screen magnification; small grey text is hard to read"],
        designed: "Plain-language summaries, a viewer role, high-contrast text.",
      },
    ],
  },

  journey: {
    heading: "Amira renews a permit that’s about to expire",
    note: "Current-state pain points (MVP) mapped against the opportunities that shaped the redesign.",
    steps: [
      { step: "Notice", doing: "Opens the dashboard on Monday morning", thinking: "“Is anything urgent hiding in here?”", feeling: "Worried", pain: "Deadline buried among equal-weight widgets", opportunity: "A KPI row and “Due soon” surface overdue items first" },
      { step: "Investigate", doing: "Looks for the permit file and its conditions", thinking: "“Which version is current? What does the city need?”", feeling: "Frustrated", pain: "Files scattered; the assistant answers without sources", opportunity: "Cited answers link straight to the source document" },
      { step: "Act", doing: "Assigns the renewal to the site manager", thinking: "“Who owns this, and do they have the documents?”", feeling: "Relieved", pain: "Creating a task means leaving the context", opportunity: "A “Create 2 tasks” action inside the assistant’s reply" },
      { step: "Follow up", doing: "Checks progress before the deadline", thinking: "“Did it actually get submitted?”", feeling: "Confident", pain: "Status shown only as coloured text", opportunity: "Badges with a dot and a word, overdue said in text" },
      { step: "Report", doing: "Updates investors on permit status", thinking: "“I don’t want to build another deck.”", feeling: "Satisfied", pain: "Reports rebuilt by hand each quarter", opportunity: "A report builder that fills sections from live data" },
    ],
  },

  ia: {
    heading: "Six places to go, never more than two levels deep",
    signedOut: [
      ["Sign in", "Continue with Google or Microsoft · Forgot password → Verify code → New password"],
      ["Create account", "Onboarding: Workspace → Connect systems → Invite team"],
    ] as const,
    sections: [
      ["Dashboard", "Key figures · Projects summary · Due soon · Ask the assistant"],
      ["Projects", "New project · Project detail: Overview, Documents, Tasks, Team"],
      ["Tasks", "Filter by project · Assigned to me · New task"],
      ["Assistant", "Conversations · Context: all or one project · Cited sources → actions"],
      ["Team", "Invite member · Roles: Admin, Manager, Contributor, Viewer"],
      ["Reports", "New report: Scope → Sections → Recipients → Review"],
    ] as const,
    always: [
      ["Settings", "Profile · Security · Notifications · Integrations · Billing"],
      ["Global header", "Breadcrumb · Search (Ctrl K) · Notifications · Account"],
    ] as const,
    path: ["Create account", "Onboarding", "Dashboard", "Ask the assistant", "Create tasks", "Track in Tasks", "Send report"],
  },

  decisions: {
    heading: "Quiet by default, loud only when it matters",
    rows: [
      ["Hierarchy", "Five equal widgets", "A KPI row, then projects and “Due soon”. Overdue is the only red on the page."],
      ["Colour", "Purple everywhere", "One accent for actions and the current place; everything else neutral."],
      ["Trust", "Unsourced answers", "Every assistant claim links to its document, and turns into a task in one click."],
      ["Onboarding", "Three reading modules", "Three doing steps, skippable, ending on the dashboard."],
      ["Consistency", "One-off screens", "Shared sidebar and header components, one dialog pattern, shadcn primitives."],
    ] as const,
    a11y: [
      "Text at 4.5:1 or more; input borders at 3:1",
      "A visible 2px focus ring on every control",
      "A skip link, and header, nav and main landmarks",
      "A visible label on every field; errors in words, not colour",
      "Status badges pair colour with a dot and a word",
      "Named icon buttons, ~44px targets",
      "The current tab, step and page announced",
      "Motion off under reduced motion",
    ],
    next: [
      "Usability test the permit-renewal flow with 5 project directors",
      "Measure time-to-first-task and trust in the assistant’s answers · [OPEN: results]",
      "Design mobile site views for Youssef",
    ],
  },

  /** The key screens, in the order a project director meets them, rendered from the canvas */
  screens: [
    { title: "Sign in", src: "/work/ai-re/sign-in.webp", h: 900, alt: "AI-RE's sign-in screen: Welcome back, Google and Microsoft sign-in, an email and password form, and a quiet panel showing one project's progress", caption: "The form gets the whole screen back; one quiet brand mark." },
    { title: "Onboarding", src: "/work/ai-re/onboarding.webp", h: 900, alt: "AI-RE's onboarding, step 1 of 3: name your workspace and choose what you mostly build", caption: "Three doing steps: workspace, connect systems, invite the team." },
    { title: "Dashboard", src: "/work/ai-re/dashboard.webp", alt: "AI-RE's dashboard: four key figures, a projects table with progress and status as a dot and a word, Due soon tasks with the overdue one first, and Ask the assistant", caption: "What needs attention, in one scan: key figures, then projects and “Due soon”." },
    { title: "Virtual assistant", src: "/work/ai-re/assistant.webp", alt: "AI-RE's assistant answering which permits expire this month, each claim with a numbered source document and a Create 2 tasks button", caption: "Answers that cite their documents, and turn into tasks in one click." },
    { title: "Projects", src: "/work/ai-re/projects.webp", alt: "AI-RE's projects: filters by status, and six project cards each with status, phase, progress, due date and open tasks", caption: "Every project with its status as a dot and a word, not colour alone." },
    { title: "Project detail", src: "/work/ai-re/project-detail.webp", alt: "AI-RE's project detail for Harbor View Residences: tabs, four key figures, milestones and the project team", caption: "Overview, documents, tasks and team, never more than two levels deep." },
    { title: "Tasks", src: "/work/ai-re/tasks.webp", alt: "AI-RE's tasks: a table of tasks with project, assignee, priority as an arrow and a word, and due date, overdue ones said in words", caption: "Filter by project, see what’s assigned to you, add a task in place." },
    { title: "Reports", src: "/work/ai-re/reports.webp", alt: "AI-RE's report builder, step 2 of 4: choose sections, with a live preview of the report", caption: "Scope, sections, recipients, review: filled from live data." },
  ] as readonly Screen[],
} as const;
