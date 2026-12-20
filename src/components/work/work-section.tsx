import { cn } from "@/lib/utils";
import { WorkFolder } from "./work-folder";

const label = "font-mono text-xs tracking-[0.2em] uppercase";

/**
 * Selected work, ranked (most to least important): first one closed folder holding them all (work-folder.tsx), which opens
 * into the stack of project sheets (work-list.tsx).
 * A light section (off-white): muted text is neutral-600 for AA contrast on white,
 * and the accent appears only as the #1 project's square (small accent text is kept off white).
 */
export function WorkSection({ startOpen = false }: { startOpen?: boolean }) {
  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      // Rises over the hero like the later sheets (globals.css .sheet-rise)
      className="tone-light sheet-rise relative z-20 scroll-mt-20 bg-neutral-50 px-4 py-24 text-neutral-950 sm:px-10 sm:py-32"
    >
      <div className="mb-12 grid gap-3">
        <p className={cn(label, "text-neutral-600")}>Work</p>
        <h2
          id="work-heading"
          className="scroll-focus font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl"
        >
          Selected work
        </h2>
        {/* From the previous site */}
        <p className="max-w-[60ch] text-neutral-600">
          From the problem as it arrived to the product that shipped.
        </p>
      </div>

      <WorkFolder startOpen={startOpen} />
    </section>
  );
}
