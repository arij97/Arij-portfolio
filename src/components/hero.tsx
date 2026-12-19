import { HeroPattern } from "@/components/hero-pattern";
import { HeroHopper } from "@/components/hero-hopper";
import { ScrollCue } from "@/components/scroll-cue";

/** The headline's letters, one span each, so the writing square can bring them into focus one by one (decorative: the heading carries the words) */
function Letters({ text }: { text: string }) {
  return (
    <>
      {[...text].map((c, i) =>
        c === " " ? (
          " "
        ) : (
          <span key={i} className="hero-letter" aria-hidden="true">
            {c}
          </span>
        ),
      )}
    </>
  );
}

/**
 * Hero, after dakshgajjar.com's: a plain white screen (fixed colours, the same in either theme), one huge
 * heavy headline in black, tight and left-aligned, each line coming into focus out of a soft
 * blur in turn (globals.css .hero-line); the first line rests a little soft, the second sharp: from
 * blur to focus. Arij's own copy sits small at the bottom left and "Scroll to enter" is at the bottom
 * right. The site's focus square writes the headline: it hops from letter to letter and each comes into
 * focus as it lands, then it rests at the end (hero-hopper.tsx), and the site's grid pattern fades in very faintly on the right of a desktop screen (hero-pattern.tsx). Real text throughout, so it reads and zooms like any page. The page's h1 stays for screen readers.
 */
export function Hero() {
  return (
    <section
      id="hero"
      tabIndex={-1}
      aria-label="Hero"
      className="tone-fixed relative z-20 flex min-h-svh flex-col justify-center overflow-x-clip bg-white px-4 pt-28 pb-20 text-[#0a0a0a] outline-none sm:px-10 sm:pb-24"
    >
      {/* The other side: the site's grid pattern, very faint, on the right of a desktop screen (decorative) */}
      <HeroPattern />
      {/* The page's h1: Arij's name, for screen readers and search (always present) */}
      <h1 className="sr-only">Arij Ben Hammadi</h1>
      {/* The writing square: the focus square hops along the headline and brings each letter into focus (decorative) */}
      <HeroHopper />
      {/* The headline, and Arij's own copy right under it */}
      <div className="hero-exit relative z-10 grid gap-8 sm:gap-14">
        {/* Archivo, heavy, uppercase, tight, the size of the screen's width */}
        <h2 aria-label="From blur to focus." className="font-display text-[clamp(3.4rem,14.7vw,17rem)] leading-[0.78] font-extrabold tracking-[-0.085em] text-[#0a0a0a] uppercase [font-stretch:100%]">
          <span className="hero-line" style={{ "--i": 0, "--rest-blur": "3px", "--rest-opacity": 0.82 } as React.CSSProperties}>
            <Letters text="From blur" />
          </span>{" "}
          <span className="hero-line" style={{ "--i": 1 } as React.CSSProperties}>
            <Letters text="to focus." />
          </span>
        </h2>
        <div className="grid max-w-[44ch] gap-3 leading-snug sm:max-w-[52ch]">
          <p className="text-xl font-medium text-[#0a0a0a] sm:text-2xl sm:whitespace-nowrap">I turn blurred ideas into clear, working experiences.</p>
          <p className="text-base text-[#525252] sm:text-xl">
            I’m a Design Engineer bridging design, code, and AI to turn complexity into clarity. From the first
            pixel to the final build, I make things happen.
          </p>
        </div>
      </div>

      {/* The cue, bottom right */}
      <div className="absolute right-4 bottom-6 z-10 sm:right-10 sm:bottom-8">
        <ScrollCue />
      </div>
    </section>
  );
}
