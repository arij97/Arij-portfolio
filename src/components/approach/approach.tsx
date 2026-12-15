"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { APPROACH_INTRO, STEPS } from "./approach-data";

const label = "font-mono text-xs tracking-[0.2em] uppercase";

/**
 * Approach: how Arij works, in five steps. A light section (off-white), so muted text is
 * neutral-600 for AA contrast.
 *
 * A path through the process: one line down the left that fills red as you scroll, with the
 * hollow focus square riding it to the step in focus. Each step's number sits in its card next to
 * the title, big and red: filled once walked, outlined ahead. The step in focus gets a thin accent
 * outline; the others stay plain and a touch soft (globals.css .approach-*). The heading stays pinned
 * on the left on desktop.
 * No JS, no IntersectionObserver or reduced motion: every step simply sharp, stations filled.
 */
export function Approach() {
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const [pull, setPull] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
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

  // The red fill runs down the path to the station in focus
  useEffect(() => {
    const paint = () => {
      const wrap = list.current;
      const station =
        items.current[active]?.querySelector<HTMLElement>("[data-station]");
      if (!wrap || !station || !fill.current) return;
      const a = wrap.getBoundingClientRect();
      const b = station.getBoundingClientRect();
      const y = `${b.top - a.top + b.height / 2}px`;
      fill.current.style.height = y;
      // The square rides the end of the fill
      fill.current.parentElement?.style.setProperty("--fill", y);
    };
    paint();
    window.addEventListener("resize", paint);
    return () => window.removeEventListener("resize", paint);
  }, [active, pull]);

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
            className="scroll-focus font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl"
          >
            Approach
          </h2>
          {/* [DRAFT COPY] */}
          <p className="max-w-[36ch] text-neutral-600">{APPROACH_INTRO}</p>
          {/* The focus gauge: where you are in the process, five pills filling to the step in
              focus with a short glide (decorative: the list itself says it). [DRAFT COPY] label */}
          <div
            data-testid="approach-gauge"
            aria-hidden="true"
            className="mt-4 grid w-fit gap-2"
          >
            <p className={cn(label, "text-neutral-600")}>
              Step{" "}
              <span className="approach-gauge-n inline-block overflow-hidden align-bottom text-neutral-950">
                <span key={active} className="approach-roll inline-block tabular-nums">
                  {String(active + 1).padStart(2, "0")}
                </span>
              </span>{" "}
              / {String(STEPS.length).padStart(2, "0")}
            </p>
            <div className="flex gap-1.5">
              {STEPS.map((step, i) => (
                <span
                  key={step.title}
                  data-lit={i <= active}
                  className="approach-pill relative h-[18px] w-2.5 overflow-hidden rounded-[3px] bg-black/15"
                >
                  <span className="approach-pill-fill absolute inset-0 bg-brand" />
                </span>
              ))}
            </div>
          </div>
        </div>

        <div ref={list} className="relative md:py-[6vh]">
          {/* The path: a thin line, filling red to the step in focus (decorative; outside the
              list so the list holds only its steps) */}
          <span
            data-testid="approach-path"
            data-step={pull ? active : undefined}
            aria-hidden="true"
            className="approach-path pointer-events-none absolute top-0 bottom-0 left-3 w-px bg-black/15 sm:left-4"
          >
            <span
              ref={fill}
              className="approach-fill absolute inset-x-0 top-0 bg-brand"
            />
            {/* The focus square rides the line to the step in focus */}
            <span
              data-testid="approach-marker"
              className="approach-marker absolute -left-[11px] size-[23px] border-[1.5px] border-brand bg-neutral-50"
            />
          </span>
          <ol aria-label="How I work" className="relative grid gap-8 md:gap-12">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                ref={(el) => {
                  items.current[i] = el;
                }}
                data-active={pull ? String(i === active) : undefined}
                data-passed={pull ? String(i <= active) : undefined}
                className="approach-step relative pl-9 sm:pl-12"
              >
                <div className="approach-card relative grid gap-4 border border-transparent p-5 sm:p-7">
                  {/* The number sits next to the title: big and red (decorative) */}
                  <div className="flex items-start gap-4 sm:gap-6">
                    <span
                      data-station=""
                      aria-hidden="true"
                      className="approach-station shrink-0 overflow-hidden font-display text-6xl leading-[0.8] font-extrabold text-brand [font-stretch:75%] sm:text-7xl"
                    >
                      {/* Rolls up into place when the step comes into focus (globals.css) */}
                      <span className="approach-roll inline-block">{String(i + 1).padStart(2, "0")}</span>
                    </span>
                    <h3 className="pt-1 font-display text-3xl leading-[0.95] font-extrabold uppercase [font-stretch:75%] sm:text-5xl">
                      {step.title}
                    </h3>
                  </div>
                  <p className="max-w-[48ch] text-lg leading-relaxed text-neutral-950">
                    {step.line}
                  </p>
                  <ul
                    aria-label="Where this shows up"
                    className="flex flex-wrap gap-2"
                  >
                    {step.proof.map((p, k) => (
                      <li
                        key={p}
                        // Comes into focus one after another when the step does (globals.css)
                        style={{ "--i": k } as CSSProperties}
                        className={cn(
                          label,
                          "approach-chip border border-black/15 px-2.5 py-1.5 tracking-[0.12em] text-neutral-700",
                        )}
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
      </div>
    </section>
  );
}
