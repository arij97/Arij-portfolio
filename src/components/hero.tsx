import { HeroAgents } from "@/components/hero-agents";
import { HeroLogoGame } from "@/components/hero-logo-game";
import { MorphTile } from "@/components/morph-tile";
import { MotionPause } from "@/components/motion-pause";

/** Headline type: big, plain, condensed, centred. */
const HEADLINE =
  "font-display text-[clamp(3.6rem,12vw,11.5rem)] lg:text-[clamp(4rem,7.6vw,9.5rem)] text-left leading-[0.9] font-extrabold tracking-tight text-foreground uppercase [font-stretch:75%]";

/**
 * Hero, right after the intro hands off (after vandslab.com's hero, in Arij's style): everything
 * left-aligned on plain black (the text on the left, the 3D logo on the right on a desktop and above the text on a phone), the headline huge on two lines, each split by a square tile that turns
 * through a pink square, four squares and her mark (morph-tile.tsx). Then Arij's own copy. Behind it
 * all, one big puffy 3D KORA logo floats (hero-logo.tsx).
 * Three AI agents build it in front of you once, as the intro hands over (hero-agents.tsx): the
 * parts they build are marked data-build-part. "Pause motion" stops the turning tiles and the logo.
 * On phones the text takes the full width.
 */
export function Hero() {
  return (
    <section
      id="hero"
      tabIndex={-1}
      aria-label="Hero"
      className="tone-dark relative z-20 flex min-h-svh flex-col items-start justify-end overflow-x-clip bg-black px-4 pt-28 text-left outline-none sm:px-10"
    >
      {/* The page's h1: Arij's name, for screen readers and search (always present, unlike the intro) */}
      <h1 className="sr-only">Arij Ben Hammadi</h1>
      {/* (kept empty: the soft glow that once sat here is gone, the hero is plain black) */}
      <div data-testid="hero-drop" aria-hidden="true" className="hero-drop pointer-events-none absolute inset-0 overflow-hidden" />
      {/* As this part leaves the screen it softens and sinks back while the next section rises
          over it (globals.css .hero-exit, .sheet-rise): focus handed on, not cut */}
      <div data-hero-build="static" className="hero-exit relative z-10 flex w-full flex-1 flex-col items-start justify-start pt-4 pb-20 text-left sm:pt-8 lg:justify-center lg:pt-0 lg:pb-32">
        {/* The floating 3D logo: beside the text on a desktop, above it on a phone (a button too: it opens the surprise popover; the Code agent floats it in) */}
        <HeroLogoGame data-build-part="logos" className="pointer-events-none relative -z-10 mb-6 h-[32svh] w-full lg:absolute lg:-top-28 lg:right-[calc(50%-50vw)] lg:bottom-0 lg:mb-0 lg:h-auto lg:w-[52vw]" />
        <h2 className={HEADLINE}>
          {/* Each line split by a turning tile (decorative); the spaces keep the words apart for
              screen readers, which hear "From blur to focus." */}
          <span data-build-part="line-1" className="inline-block">
            From <MorphTile /> blur
          </span>{" "}
          <br />
          <span data-build-part="line-2" className="inline-block">
            to <MorphTile offset={0.6} /> focus.
          </span>
        </h2>
        {/* Arij's own copy: bigger and easy to read */}
        <div className="relative mt-10 grid max-w-[44ch] justify-items-start gap-4 leading-relaxed sm:max-w-none">
          <div data-build-part="copy" className="grid gap-4">
            <p className="text-xl font-medium text-foreground sm:text-2xl sm:whitespace-nowrap">I turn blurred ideas into clear, working experiences.</p>
            <p className="max-w-[44ch] text-lg text-muted-foreground sm:text-xl">
              I’m a Design Engineer bridging design, code, and AI to turn complexity into clarity. From the
              first pixel to the final build, I make things happen.
            </p>
          </div>
        </div>
        {/* The three agents who build the hero, once (decorative) */}
        <HeroAgents />
      </div>
      <MotionPause />
    </section>
  );
}
