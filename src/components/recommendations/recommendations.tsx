"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import { FocusHeading } from "@/components/focus-heading";
import { FocusCard, useComesIntoFocus } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import { RECOMMENDATIONS, type Recommendation } from "./recommendations-data";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const HEADING = "Recommendations";
const HEADING_TYPE =
  "font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl";
/** Cards come into focus one after another (ms). */
const CARD_STAGGER = 150;

/**
 * One focus quote, in a frosted-glass card: the pulled-out line big, who said it, and the full
 * text behind a disclosure. Blur to focus: the card sharpens into view as it scrolls in
 * (FocusCard); hovering it keeps it sharp while the others soften (globals.css .rec-grid);
 * opening it brings the whole recommendation into focus.
 */
function Quote({ rec, index }: { rec: Recommendation; index: number }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <FocusCard
      aria-label={`Recommendation from ${rec.name}`}
      className="rec-card flex flex-col gap-6 border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl sm:p-8"
      style={
        {
          transitionDelay: `${index * CARD_STAGGER}ms`,
          "--card-delay": `${index * CARD_STAGGER}ms`,
        } as CSSProperties
      }
    >
      {/* The one accent: a big opening mark. It lands first, then the words sharpen in. */}
      <span
        aria-hidden="true"
        className="rec-mark font-display -mb-6 text-6xl leading-none font-extrabold text-brand"
      >
        “
      </span>
      <blockquote className="text-xl leading-snug text-foreground sm:text-2xl">
        <p>
          {/* Screen readers hear one sentence; the words are visual only */}
          <span className="sr-only">{rec.pull}</span>
          <span aria-hidden="true">
            {rec.pull.split(" ").map((word, i) => (
              <span
                key={i}
                className="rec-word inline-block"
                style={{ "--i": i } as CSSProperties}
              >
                {word}&nbsp;
              </span>
            ))}
          </span>
        </p>
      </blockquote>

      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center border border-white/25 font-mono text-xs tracking-wider text-foreground"
        >
          {rec.initials}
        </span>
        <div className="grid gap-0.5">
          <p className="font-medium text-foreground">{rec.name}</p>
          <p className={cn(label, "text-muted-foreground")}>{rec.role}</p>
          <p className={cn(label, "text-muted-foreground")}>
            {rec.relationship}
          </p>
        </div>
      </div>

      {/* Full text: opens smoothly (grid rows 0fr → 1fr); inert while closed so it's skipped */}
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows,opacity,filter] duration-500 ease-out motion-reduce:transition-none",
          open
            ? "grid-rows-[1fr] opacity-100 blur-none"
            : "grid-rows-[0fr] opacity-0 blur-sm",
        )}
      >
        <div className="overflow-hidden">
          <div className="grid gap-3 pb-1 leading-relaxed text-muted-foreground">
            {rec.text.map((para) => (
              <p key={para}>{para}</p>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        // Spoken name starts with the visible words, then says whose (WCAG 2.5.3)
        aria-label={`${open ? "Show less" : "Read full recommendation"} from ${rec.name}`}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          label,
          "group/read mt-auto flex min-h-11 w-fit items-center gap-2 text-foreground underline-offset-4 hover:underline",
          "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "size-2 bg-brand transition-transform",
            open && "rotate-45",
          )}
        />
        <span aria-hidden>{open ? "Show less" : "Read full recommendation"}</span>
      </button>
    </FocusCard>
  );
}

/**
 * Recommendations, right under Selected work: three focus quotes in frosted cards on black,
 * with a soft accent glow drifting behind them and the hero's focus square on the heading.
 * Arrival, blur to focus: the black sheet rises over the off-white Work section as you scroll
 * (scroll-driven, globals.css .sheet-rise), the heading writes in letter by letter, and the
 * cards come into focus one after another. Reduced motion: all simply sharp.
 */
export function Recommendations() {
  const head = useRef<HTMLDivElement>(null);
  const headFocus = useComesIntoFocus(head);

  return (
    // Off-white behind the sheet, so its rounded top edge shows against Work while it rises
    <div className="tone-light relative z-20 bg-neutral-50">
      <section
        id="recommendations"
        aria-labelledby="recommendations-heading"
        className="tone-dark sheet-rise relative scroll-mt-20 bg-black px-4 py-24 text-foreground sm:px-10 sm:py-32"
      >
        <div
          ref={head}
          data-focus={headFocus}
          className="rec-head mb-14 grid gap-3"
        >
          <p className={cn(label, "text-muted-foreground")}>In their words</p>
          <FocusHeading
            id="recommendations-heading"
            className={HEADING_TYPE}
            squareClassName="size-[clamp(2rem,6vw,4rem)]"
            testIdPrefix="rec"
          >
            <span className="sr-only">{HEADING}</span>
            <span aria-hidden="true">
              {[...HEADING].map((ch, i) => (
                <span
                  key={i}
                  className="rec-letter inline-block"
                  style={{ "--i": i } as CSSProperties}
                >
                  {ch}
                </span>
              ))}
            </span>
          </FocusHeading>
        </div>
        <div className="relative">
          {/* Soft accent glow drifting behind the cards: the frosted glass blurs it (decorative) */}
          <div
            data-testid="rec-glow"
            aria-hidden="true"
            className="rec-glow pointer-events-none absolute -inset-x-4 -inset-y-16 overflow-hidden sm:-inset-x-10"
          />
          <div className="rec-grid relative grid gap-6 lg:grid-cols-3 lg:gap-8">
            {RECOMMENDATIONS.map((rec, i) => (
              <Quote key={rec.name} rec={rec} index={i} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
