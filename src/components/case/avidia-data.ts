// The Avidia case study (/work/avidia). Every word comes from Arij's Avidia canvas ("Avidia mobile
// redesign": Case study and UX research). [DRAFT COPY] for Arij to review. [OPEN: Avidia] her role,
// the timeline, who she worked with and the outcome are still to come. The screens in
// public/work/avidia/ are rendered from the canvas's own screen files (390 px phones, at 2×). The
// original app's screenshots stay out: one shows what looks like a real email address.

/** h: the image's height in px when it isn't the usual 1688 */
export type PhoneScreen = { title: string; caption: string; src: string; alt: string; h?: number };

export const AVIDIA = {
  number: "004",
  title: "Avidia",
  tagline: "Making HR self-service clear and accessible on mobile.",
  intro:
    "I redesigned the Avidia employee app so people can request leave, follow approvals and check their pay in fewer steps. Every screen now meets WCAG 2.2 AA.",
  tags: ["Mobile UX", "HR self-service", "Accessibility"],
  meta: [
    ["Role", "[OPEN: your role]"],
    ["Platform", "iOS and Android"],
    ["Scope", "10 screens, 4 core flows"],
    ["Tools", "Figma, shadcn/ui, React"],
    ["Timeline", "[OPEN: start – end, year]"],
  ] as const,

  context: [
    "Avidia Software makes cloud HR, payroll and talent software. Its mobile app is the employee side of the platform: one place to handle HR requests, see pay and stay in touch with the team.",
    "The customers I designed for work across the Middle East and North Africa: pay is in EGP and the holiday calendar follows the region.",
  ],
  users: [
    ["Employees", "Check leave balances, request time off, follow status, view payslips, find colleagues"],
    ["Managers", "Approve or decline team requests, see who’s out before planning work"],
    ["HR admins", "Set the leave policies, holidays and pay data the app shows"],
  ] as const,

  problem: {
    heading: "It worked, but it was hard to read, hard to tap and easy to get wrong",
    intro: "I audited more than 30 screens and grouped what I found into three themes.",
    themes: [
      { title: "Hard to read and tap", points: ["Light blue text on gradients failed contrast", "Tab items, badges and icon buttons were far under 44 px", "Request status relied on colour alone"] },
      { title: "Flows that made people stop", points: ["“Please check your email” sat above an email field", "People had to pick “accrual” or “event” leave before starting", "An end time before the start time was accepted silently"] },
      { title: "Content people couldn’t trust", points: ["Payroll figures didn’t add up to the net pay", "Mixed Title Case and a misspelled “Appointement”", "Icon-only buttons had no labels"] },
    ],
  },
  methods: [
    ["Heuristic review", "Every screen checked against Nielsen’s 10 usability heuristics."],
    ["Accessibility audit", "Contrast, target size, labels, errors and focus, against WCAG 2.2 AA."],
    ["Task analysis", "Each core task walked step by step to find where people stall."],
    ["Content audit", "Labels, headings, errors and numbers checked for clarity and accuracy."],
  ] as const,
  findings: [
    ["Light text on gradient backgrounds fails contrast", "Splash, code screen, empty states, tab labels", "WCAG 1.4.3", "High"],
    ["Tap targets far under 44 px", "Tab bar, count badges, icon buttons, checkbox", "WCAG 2.5.8", "High"],
    ["Status shown by colour only", "Request lists, approvals, payroll bar", "WCAG 1.4.1", "High"],
    ["End time before start time is accepted", "New event leave form", "Heuristic: error prevention", "High"],
    ["Submit greys out with no reason", "Leave forms", "Heuristic: help users recover from errors", "High"],
    ["“Accrual” or “event” choice before starting", "Leave hub", "Heuristic: match the real world", "Medium"],
    ["Heading doesn’t match the step", "Email step: “Please check your email”", "Heuristic: visibility of system status", "Medium"],
    ["Payroll totals don’t add up", "Payroll summary, payslip", "Heuristic: consistency and standards", "High"],
    ["Placeholders used as labels", "Sign in, leave forms", "WCAG 3.3.2", "Medium"],
    ["Icon-only buttons without labels", "Headers, employee profile", "WCAG 4.1.2", "Medium"],
    ["Long names cut off", "Employee list", "Heuristic: recognition over recall", "Low"],
    ["Mixed casing and a typo (“Appointement”)", "Forms, headings", "Heuristic: consistency and standards", "Low"],
    ["Year picker adds a step", "Who’s out, celebrations", "Heuristic: minimalist design", "Low"],
  ] as const,

  personas: {
    note: "Three proto-personas, built from the audit and the app’s roles. Each ends with the assumption I would test first.",
    people: [
      { name: "The employee", use: "Uses the app a few times a month", goal: "Book time off and know it’s approved, without asking HR.", stuck: "Asked to choose “accrual” or “event” leave, or when Submit greys out with no reason.", test: "Most requests are full days of vacation." },
      { name: "The manager", use: "Checks the app between meetings", goal: "Clear team requests fast and plan around who’s out.", stuck: "Approvals are split across screens and statuses look alike in colour.", test: "Managers decide from the list, without opening each request." },
      { name: "The HR admin", use: "Sets policies on the web, answers questions", goal: "Fewer “how many days do I have?” and “is my pay right?” questions.", stuck: "Payslip totals don’t add up, so employees ask HR to explain.", test: "Leave and pay questions are the top reasons employees contact HR." },
    ],
  },
  journey: {
    before: [
      ["Open the Leave tab", "Two request buttons at the bottom", false],
      ["Choose “accrual” or “event”", "Stall point: policy words", true],
      ["Pick a type from a dropdown", "Options hidden until opened", false],
      ["Enter dates and times", "Placeholders as labels", false],
      ["Times go unchecked", "Stall point: 09:00 → 06:00 accepted", true],
      ["Submit is greyed out", "Stall point: no reason given", true],
      ["Small success sheet", "No summary of what was sent", false],
    ] as const,
    after: [
      ["Tap “Request leave” on Home", "One entry point"],
      ["Pick a leave type card", "Balance shown on each card"],
      ["Enter dates or times", "Errors appear as you type, with a fix"],
      ["Check duration and balance", "Calculated for you"],
      ["Submit and see a summary", "Status and next steps"],
    ] as const,
  },
  principles: [
    ["Use the employee’s words", "“Vacation” and “Appointment”, not “accrual” and “event”.", "Findings 6, 12"],
    ["One obvious next step", "Each screen has a single main action and a heading that says where you are.", "Findings 7, 13"],
    ["Never a dead end", "Errors explain the fix, numbers add up, buttons never grey out without a reason.", "Findings 4, 5, 8"],
    ["Readable by everyone", "AA contrast, 44 px targets, visible labels, status in words.", "Findings 1–3, 9–11"],
  ] as const,
  process: [
    ["Audit", "Every screen against WCAG 2.2 AA and usability heuristics"],
    ["Focus on core tasks", "Request leave, approve a request, check pay"],
    ["Redesign the flows", "New layouts, one entry point, plain sentence-case copy"],
    ["Design system", "shadcn/ui tokens tuned for contrast and touch"],
    ["Prototype in code", "All 10 screens in React to test validation and focus"],
  ] as const,

  decisions: [
    ["Sign in", "Placeholder-only fields, mislabelled email step, 4-digit code", "Visible labels, Show/Hide password, a sign-in code option, a 6-digit code with the address shown", "People know where they are and can fix a typo"],
    ["Home", "A menu of links with small count badges", "Leave balance, one main “Request leave” button, an approvals banner for managers", "The most common task is one tap away"],
    ["Request leave", "Pick “accrual” or “event” first, then a dropdown form", "One entry point, leave types as choice cards, a “Full days / Part of a day” switch", "Employees choose what they need, not a policy category"],
    ["Validation", "Wrong times accepted, Submit greyed out with no reason", "Inline errors with a suggested fix (“Did you mean 18:00?”); duration and balance calculate on their own", "Mistakes are caught before they reach a manager"],
    ["Approvals", "Separate screens per leave type", "“My requests” and “Team approvals” tabs, Approve or Decline in place", "Managers clear their queue without leaving the list"],
    ["Payroll", "A colour-coded bar, figures that didn’t add up", "Net pay first, a labelled “How it adds up” breakdown, payslip download", "Clear, correct numbers build trust in pay"],
    ["Directory", "Dense cards, cut-off names, icon-only actions", "Search, department filters, wrapping names, labelled Call / Email / Message", "Long names stay readable and every action is clear"],
  ] as const,

  a11y: {
    figures: [
      ["5.4:1", "Primary blue on white, for text and buttons"],
      ["44 px", "Minimum size of every control"],
      ["Icon + word", "On every status, never colour alone"],
    ] as const,
    rows: [
      ["Light text on light backgrounds", "1.4.3 Contrast (minimum)", "One primary blue and darker secondary text (7.7:1)"],
      ["Faint field borders", "1.4.11 Non-text contrast", "Input borders at 3.2:1"],
      ["Small tap targets", "2.5.8 Target size (minimum)", "Every control at least 44 × 44 px"],
      ["Status shown by colour only", "1.4.1 Use of colour", "Approved, Pending, Declined each have an icon and a word"],
      ["Silent or unclear errors", "3.3.1 Error identification, 3.3.3 Error suggestion", "Inline errors linked to their field, with a suggested fix"],
      ["Placeholders used as labels", "1.3.1 Info and relationships, 3.3.2 Labels", "A visible label above every field"],
      ["Unlabelled icon buttons", "4.1.2 Name, role, value", "A spoken name on every icon button"],
      ["Screen changes not announced", "2.4.2 Page titled, 2.4.3 Focus order", "The page title updates and focus moves to the new screen"],
    ] as const,
  },
  system: {
    body: [
      "I built the redesign on shadcn/ui so design and code share one set of tokens and components. I kept the brand blue as the primary colour and adjusted the defaults that failed accessibility.",
      "I handed off a React and Tailwind project with all 10 screens and a README explaining each change, so developers could reuse it directly.",
    ],
    tokens: [
      ["Primary colour", "Near-black", "#0B6FA8"],
      ["Secondary text", "#71717A", "#52525B"],
      ["Field border", "#E4E4E7", "#8E8E96"],
      ["Button height", "Up to 40 px", "44 px"],
      ["Input height", "36 px", "44 px, 16 px text"],
    ] as const,
  },
  learned: [
    "Policy words leak into interfaces. Asking “what does the employee call this?” removed a whole decision step.",
    "A disabled button is a dead end. Explaining what’s missing keeps people moving.",
    "Accessibility helps everyone. Bigger targets and clearer text help people on the go too.",
  ],
  next: [
    "Test the request flow with 5 employees, on their own phones",
    "Run the app with VoiceOver and TalkBack users",
    "Track request completion rate and time to approval before and after launch",
    "Ask HR which leave and pay questions they get most",
  ],

  /** The redesigned screens, in the order an employee meets them */
  screens: [
    { title: "Sign in", src: "/work/avidia/sign-in.webp", caption: "Visible labels, Show/Hide password and a sign-in code option.", alt: "Avidia sign in: Welcome back, a labelled work email and password, Show, Keep me signed in, Sign in, and Email me a sign-in code" },
    { title: "Home", src: "/work/avidia/home.webp", caption: "The leave balance, one main “Request leave” button, and approvals for managers.", alt: "Avidia home: Good morning, Samantha; vacation and sick leave balances, a Request leave button, 3 requests need your approval, and who’s out this week" },
    { title: "Leave", src: "/work/avidia/leave.webp", caption: "“My requests” and “Team approvals”, each status an icon and a word.", alt: "Avidia leave: balances, My requests and Team approvals tabs, and requests marked Pending, Approved and Declined with an icon and a word" },
    { title: "New leave request", src: "/work/avidia/new-request.webp", h: 2520, caption: "Leave types as cards; a wrong time caught as you type, with the fix.", alt: "Avidia new leave request: leave types as cards with Appointment chosen, Part of a day, and an inline error: End time must be after 09:00. Did you mean 18:00?" },
    { title: "Request sent", src: "/work/avidia/request-sent.webp", caption: "A confirmation people can trust: what was sent, and what happens next.", alt: "Avidia request sent: a summary of type, dates, duration, balance if approved and a Pending status, with View my requests" },
    { title: "Payroll", src: "/work/avidia/payroll.webp", caption: "Net pay first, then “How it adds up”, figures that actually add up.", alt: "Avidia payroll: net pay 15,290.19 EGP with Download payslip, and How it adds up: earnings, deductions, other adjustments and net pay" },
    { title: "Who’s out", src: "/work/avidia/whos-out.webp", caption: "Who’s out, by time range, without a year picker.", alt: "Avidia who’s out: Today, This week and Next 2 weeks, and three people out this week with their dates and when they’re back" },
    { title: "Employees", src: "/work/avidia/employees.webp", caption: "Search, department filters, and long names that wrap instead of cutting off.", alt: "Avidia employees: search, department filters, and six people with their role and team, a long name wrapping onto two lines" },
    { title: "Employee profile", src: "/work/avidia/profile.webp", caption: "Labelled Call, Email and Message, never icons alone.", alt: "Avidia employee profile for James Arthur: labelled Call, Email and Message buttons, and work information: manager, team, office and department" },
  ] as readonly PhoneScreen[],
} as const;
