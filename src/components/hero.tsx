import { FocusHeading } from "@/components/focus-heading";

/** Headline type: big, plain, condensed. */
const HEADLINE =
  "font-display text-[clamp(4.25rem,17vw,15rem)] leading-[0.86] font-extrabold tracking-tight text-foreground uppercase [font-stretch:75%]";

const FACTS = [
  "Design Engineer · ClearCompany",
  "Design systems · AI · Accessibility",
  "FR · EN · AR",
];

/**
 * Hero, right after the intro hands off: the headline centred and big, a thin focus square
 * framing "FO". Intro copy is Arij's own; facts line from the CV.
 * The headline has a focus frame (FocusHeading): a hollow #f0251d square follows the mouse,
 * the words blur and only what's inside the square stays sharp.
 */
export function Hero() {
  return (
    <section
      id="hero"
      tabIndex={-1}
      aria-label="Hero"
      className="tone-dark relative z-20 outline-none flex min-h-svh flex-col items-center justify-center bg-black px-4 pt-28 pb-24 text-center sm:px-10"
    >
      {/* The page's h1: Arij's name, for screen readers and search (always present, unlike the intro) */}
      <h1 className="sr-only">Arij Ben Hammadi</h1>
      {/* A drop of accent shadow on the right, in the empty space: soft, blurred, subtle.
          Out of focus on purpose, so the sharp headline is the focus. Settles in on landing
          (globals.css .hero-drop). The text below is positioned so it draws above it. */}
      <div
        data-testid="hero-drop"
        aria-hidden="true"
        className="hero-drop pointer-events-none absolute inset-0 overflow-hidden"
      />
      <FocusHeading className={HEADLINE} testIdPrefix="hero">
        {/* The space keeps "blur to" apart for screen readers */}
        From blur{" "}
        <br />
        {/* A thin focus square frames "FO" */}
        to <span className="hero-fo">fo</span>cus.
      </FocusHeading>

      {/* Arij's own copy */}
      <div className="relative mt-12 max-w-[60ch] space-y-3 text-base leading-relaxed sm:text-lg">
        <p className="text-foreground">I turn blurred ideas into clear, working experiences.</p>
        <p className="text-muted-foreground">
          I’m a Design Engineer bridging design, code, and AI to turn complexity into clarity. From the
          first pixel to the final build, I make things happen.
        </p>
      </div>

      <ul
        aria-label="At a glance"
        className="relative mt-8 flex flex-col items-center gap-2 font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-8"
      >
        {FACTS.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>

    </section>
  );
}
