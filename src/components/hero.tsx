import { HeroCards } from "./hero-cards";
import { HeroFocus } from "@/components/hero-focus";

/** Headline type: big, plain, condensed. */
const HEADLINE =
  "font-display text-[clamp(4.25rem,17vw,15rem)] leading-[0.86] font-extrabold tracking-tight text-foreground uppercase [font-stretch:75%]";

/** Each pill gets the pink accent outline; white fill */
const PILL_STROKES = ["var(--accent-brand)"];

const FACTS = [
  "Design Engineer · ClearCompany",
  "Design systems · AI · Accessibility",
  "FR · EN · AR",
];

/**
 * Hero, right after the intro hands off: the headline centred and big, with a movable focus
 * square that starts on "FO" (HeroFocus). Intro copy is Arij's own; facts line from the CV.
 * The headline has a focus frame (FocusHeading): a hollow accent square follows the mouse,
 * the words blur and only what's inside the square stays sharp.
 */
export function Hero() {
  return (
    <section
      id="hero"
      tabIndex={-1}
      aria-label="Hero"
      className="tone-dark relative z-20 outline-none flex min-h-svh flex-col items-center justify-center bg-black px-4 pb-24 text-center sm:px-10"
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
      {/* What Arij does: five big cards in a fan, at the very top; they turn as you scroll, then the
          headline and her own words follow (hero-cards.tsx) */}
      <HeroCards />

      {/* As this part leaves the screen it softens and sinks back while Selected work rises over
          it (globals.css .hero-exit, .sheet-rise): focus handed on, not cut */}
      <div className="hero-exit relative flex w-full flex-col items-center">
      <HeroFocus className={HEADLINE} hintId="hero-hint">
        {/* The space keeps "blur to" apart for screen readers */}
        From blur{" "}
        <br />
        {/* The movable focus square starts on "FO" (hero-focus.tsx) */}
        to <span className="hero-fo">fo</span>cus.
      </HeroFocus>

      {/* What the square does, said plainly. [DRAFT COPY] */}
      <p id="hero-hint" className="relative mt-5 font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase sm:text-[13px] sm:tracking-[0.16em]">
        <span aria-hidden="true" className="mr-2 inline-block size-2 bg-brand align-middle" />
        Move the square to blur or focus
      </p>

      {/* Arij's own copy: bigger and easy to read */}
      <div className="relative mt-10 max-w-[44ch] space-y-4 leading-relaxed">
        <p className="text-xl font-medium text-foreground sm:text-2xl">I turn blurred ideas into clear, working experiences.</p>
        <p className="text-lg text-muted-foreground sm:text-xl">
          I’m a Design Engineer bridging design, code, and AI to turn complexity into clarity. From the
          first pixel to the final build, I make things happen.
        </p>
      </div>

      {/* Facts as square pills: solid edges and full-strength text, so they stand out and read well */}
      <ul aria-label="At a glance" className="relative mt-10 flex flex-wrap justify-center gap-2 sm:gap-3">
        {FACTS.map((f, i) => (
          <li
            key={f}
            style={{ borderColor: PILL_STROKES[i % PILL_STROKES.length] }}
            className="border-[1.5px] bg-[#ffffff] px-3 py-2 font-mono text-xs tracking-[0.14em] text-[#0a0a0a] uppercase sm:px-4 sm:text-[13px]"
          >
            {f}
          </li>
        ))}
      </ul>
      </div>

    </section>
  );
}
