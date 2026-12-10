"use client";

import { useId, useState } from "react";
import { FocusCard } from "@/components/work/focus-card";
import { cn } from "@/lib/utils";
import { RECOMMENDATIONS, type Recommendation } from "./recommendations-data";

const label = "font-mono text-[11px] tracking-[0.2em] uppercase";

/**
 * One focus quote: the pulled-out line big, who said it, and the full text behind a disclosure.
 * Blur to focus: the card sharpens into view as it scrolls in (FocusCard), and opening it
 * brings the whole recommendation into focus.
 */
function Quote({ rec }: { rec: Recommendation }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <FocusCard
      aria-label={`Recommendation from ${rec.name}`}
      className="flex flex-col gap-6 border-t border-white/15 pt-6"
    >
      {/* The one accent: a big opening mark */}
      <span aria-hidden="true" className="font-display -mb-6 text-6xl leading-none font-extrabold text-brand">
        “
      </span>
      <blockquote className="text-xl leading-snug text-foreground sm:text-2xl">
        <p>{rec.pull}</p>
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
          <p className={cn(label, "text-muted-foreground")}>{rec.relationship}</p>
        </div>
      </div>

      {/* Full text: opens smoothly (grid rows 0fr → 1fr); inert while closed so it's skipped */}
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows,opacity,filter] duration-500 ease-out motion-reduce:transition-none",
          open ? "grid-rows-[1fr] opacity-100 blur-none" : "grid-rows-[0fr] opacity-0 blur-sm",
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
        aria-label={`Read ${rec.name}'s full recommendation`}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          label,
          "group/read mt-auto flex min-h-11 w-fit items-center gap-2 text-foreground underline-offset-4 hover:underline",
          "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
        )}
      >
        <span aria-hidden className={cn("size-2 bg-brand transition-transform", open && "rotate-45")} />
        <span aria-hidden>{open ? "Show less" : "Read full recommendation"}</span>
      </button>
    </FocusCard>
  );
}

/** Recommendations, right under Selected work: three focus quotes on black. */
export function Recommendations() {
  return (
    <section
      id="recommendations"
      aria-labelledby="recommendations-heading"
      className="relative z-20 scroll-mt-20 bg-black px-4 py-24 text-foreground sm:px-10 sm:py-32"
    >
      <div className="mb-14 grid gap-3">
        <p className={cn(label, "text-muted-foreground")}>In their words</p>
        <h2
          id="recommendations-heading"
          className="font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl"
        >
          Recommendations
        </h2>
      </div>
      <div className="grid items-start gap-14 lg:grid-cols-3 lg:gap-10">
        {RECOMMENDATIONS.map((rec) => (
          <Quote key={rec.name} rec={rec} />
        ))}
      </div>
    </section>
  );
}
