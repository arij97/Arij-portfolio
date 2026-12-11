"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { APPROACH_INTRO, STEPS } from "./approach-data";

const label = "font-mono text-xs tracking-[0.2em] uppercase";

/**
 * Approach: how Arij works, in five steps. A light section (off-white), so muted text is
 * neutral-600 for AA contrast.
 *
 * Focus pull, blur to focus: like a camera pulling focus down the process, only the step in the
 * middle of the screen is sharp; the others sit blurred and dim (globals.css [data-pull]).
 * Desktop: the heading and a rail stay pinned on the left, and the hollow #f0251d square slides
 * down the rail to the step in focus. Phones: steps stack, each sharpens as it reaches the middle.
 * No JS, no IntersectionObserver or reduced motion: every step is simply sharp.
 */
export function Approach() {
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const [pull, setPull] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    if (reduced || !("IntersectionObserver" in window)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setPull(true);
    // A thin band across the middle of the screen: whichever step crosses it is in focus
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const i = items.current.indexOf(entry.target as HTMLLIElement);
          if (i >= 0) setActive(i);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const el of items.current) if (el) io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      id="approach"
      aria-labelledby="approach-heading"
      data-pull={pull ? "on" : undefined}
      className="tone-light relative z-20 scroll-mt-20 bg-neutral-50 px-4 py-24 text-neutral-950 sm:px-10 sm:py-32"
    >
      <div className="grid gap-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
        {/* Pinned on desktop while the steps scroll past */}
        <div className="grid content-start gap-3 md:sticky md:top-28 md:self-start">
          <p className={cn(label, "text-neutral-600")}>How I work</p>
          <h2
            id="approach-heading"
            className="font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl"
          >
            Approach
          </h2>
          {/* [DRAFT COPY] */}
          <p className="max-w-[36ch] text-neutral-600">{APPROACH_INTRO}</p>

          {/* Rail with the focus square (desktop only, decorative) */}
          <div aria-hidden="true" className="relative mt-10 hidden h-64 w-px bg-black/15 md:block">
            <span
              data-testid="approach-marker"
              className="approach-marker absolute -left-[11px] size-[23px] border-[1.5px] border-brand"
              style={{ "--step": active, "--steps": STEPS.length - 1 } as CSSProperties}
            />
          </div>
        </div>

        <ol aria-label="How I work" className="grid gap-16 md:gap-28 md:py-[20vh]">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              ref={(el) => {
                items.current[i] = el;
              }}
              data-active={pull ? String(i === active) : undefined}
              className="approach-step grid gap-4 sm:grid-cols-[4rem_1fr] sm:gap-6"
            >
              <span aria-hidden="true" className={cn(label, "pt-3 text-neutral-700")}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="grid gap-4">
                <h3 className="font-display text-4xl leading-[0.95] font-extrabold uppercase [font-stretch:75%] sm:text-5xl">
                  {step.title}
                </h3>
                <p className="max-w-[48ch] text-lg leading-relaxed text-neutral-950">{step.line}</p>
                <ul aria-label="Where this shows up" className="flex flex-wrap gap-2">
                  {step.proof.map((p) => (
                    <li
                      key={p}
                      className={cn(label, "border border-black/15 px-2.5 py-1.5 tracking-[0.12em] text-neutral-700")}
                    >
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
