"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Companies Arij has worked with (confirmed by Arij). Text wordmarks until logo files arrive. */
export const COMPANIES = [
  "ClearCompany",
  "EY",
  "Avidida",
  "AI-RE",
  "Cimpress",
  "Winderon",
] as const;

const label = "font-mono text-xs tracking-[0.2em] uppercase";

/** One moving row; the names appear twice so translating by -50% loops seamlessly. */
function Track({ focus }: { focus: "soft" | "sharp" }) {
  return (
    <div
      data-testid="logo-track"
      data-focus={focus}
      className={cn(
        "logo-track flex w-max items-center gap-16 px-8 group-hover:[animation-play-state:paused] sm:gap-24",
        focus === "soft" &&
          "opacity-40 blur-[1.5px] transition-[filter,opacity] duration-500 group-hover:opacity-100 group-hover:blur-none",
      )}
    >
      {[...COMPANIES, ...COMPANIES].map((name, i) => (
        <span
          key={i}
          className="font-display text-3xl font-extrabold whitespace-nowrap text-neutral-900 uppercase [font-stretch:75%] sm:text-4xl"
        >
          {name}
        </span>
      ))}
    </div>
  );
}

/**
 * "Worked with": a slow, endless row of company wordmarks. Blur to focus: names are soft
 * everywhere except inside the glass lens at the centre, where they come into focus as they
 * pass. Hover pauses the row and brings every name into focus. Reduced motion: still and sharp.
 */
export function LogoStrip() {
  const [paused, setPaused] = useState(false);
  return (
    <section
      aria-labelledby="logos-heading"
      data-paused={paused}
      className="tone-light group relative z-20 overflow-hidden border-y border-black/10 bg-neutral-50 py-12 text-neutral-950"
    >
      <div className="mb-6 flex items-center justify-between gap-4 px-4 sm:px-10">
        <h2 id="logos-heading" className={cn(label, "text-neutral-600")}>
          Worked with
        </h2>
        {/* The row moves on its own for more than 5 seconds, so it can be paused (WCAG 2.2.2) */}
        <button
          type="button"
          aria-pressed={paused}
          aria-label="Pause the moving logos"
          onClick={() => setPaused((p) => !p)}
          className={cn(
            label,
            "inline-flex min-h-11 items-center gap-2 rounded-sm px-2 text-neutral-700 hover:text-neutral-950 motion-reduce:hidden",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950",
          )}
        >
          <span aria-hidden="true">{paused ? "▶ Play" : "❚❚ Pause"}</span>
        </button>
      </div>

      {/* Screen readers: one plain list */}
      <ul className="sr-only">
        {COMPANIES.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>

      {/* Visual only: the moving rows and the lens */}
      <div aria-hidden="true" className="relative">
        <Track focus="soft" />
        {/* The same row, sharp, visible only through the lens window */}
        <div className="absolute inset-0 [clip-path:inset(-8px_calc(50%-7rem))]">
          <Track focus="sharp" />
        </div>
        {/* Glass lens */}
        <div
          data-testid="logo-lens"
          className="logo-lens glass pointer-events-none absolute -inset-y-3 left-1/2 w-56 -translate-x-1/2 rounded-xl"
        />
        {/* Soft fades at both ends so the row feels endless */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-neutral-50 to-transparent sm:w-32" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-neutral-50 to-transparent sm:w-32" />
      </div>
    </section>
  );
}
