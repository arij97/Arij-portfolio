"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { APPROACH_INTRO, STEPS, TILE_SLOTS, type Step } from "./approach-data";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad = (v: number) => String(v).padStart(2, "0");
const HEADING = "Approach";
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The step's statement: one big light sentence, its key word in pink */
function Statement({ step, className }: { step: Step; className?: string }) {
  const [before, accent, after] = step.statement;
  return (
    <p className={cn("text-[clamp(2.4rem,5.6vw,5.5rem)] leading-[1.02] font-light tracking-[-0.045em]", className)}>
      {before}
      <span className="text-brand">{accent}</span>
      {after}
    </p>
  );
}

/** The step's label: its number and name, the step's real heading */
function StepHeading({ step, i }: { step: Step; i: number }) {
  return (
    <h3 className={cn(label, "text-neutral-600")}>
      <span aria-hidden="true">( </span>
      {pad(i + 1)} · {step.title}
      <span aria-hidden="true"> )</span>
    </h3>
  );
}

/**
 * Approach: how Arij works, in five steps (after rekhchandsahu.com's services, in Arij's style).
 * The title in the display face, like Skills and the Daily toolkit, then a scene: the section holds on screen and the scroll carries it
 * sideways through the steps. Each step is two panels: its statement (a big sentence, the key word
 * in pink, and a fuller paragraph), then a grid of sharp square tiles with the step's word huge
 * across the middle; the white tiles name the methods, tools and places it shows up, and pop in one
 * by one as the grid arrives. A small black tile with the pink focus mark turns as you go, and a
 * pink line along the bottom shows how far through you are. It follows the scroll both ways and
 * never moves on its own.
 * Phones, reduced motion, or no JS: no sideways scroll; the steps simply stack, statement then
 * tiles, all readable. Everything is real text in reading order (headings, paragraphs, lists).
 */
export function Approach() {
  /** "track": the sideways scene; "stack": the steps one under another */
  const [mode, setMode] = useState<"stack" | "track">("stack");
  const [step, setStep] = useState(0);
  const section = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  // Motion allowed, and wide enough: the sideways scene
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    if (reduced) return;
    const wide = window.matchMedia("(min-width: 768px)");
    const read = () => setMode(wide.matches ? "track" : "stack");
    read();
    wide.addEventListener?.("change", read);
    return () => wide.removeEventListener?.("change", read);
  }, []);

  // The scene: the scroll through the tall section moves the track sideways
  useEffect(() => {
    if (mode !== "track") return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const sc = scene.current;
      const tr = track.current;
      const st = stage.current;
      if (!sc || !tr || !st) return;
      const box = sc.getBoundingClientRect();
      const run = sc.offsetHeight - window.innerHeight;
      // a short hold at each end, so the first statement and the last grid sit still a moment
      const p = run > 0 ? clamp01((-box.top / run - 0.03) / 0.94) : 0;
      const shift = (tr.scrollWidth - window.innerWidth) * p;
      tr.style.transform = `translate3d(${(-shift).toFixed(1)}px, 0, 0)`;
      st.style.setProperty("--p", p.toFixed(4));
      // a panel's tiles pop in once it's mostly on screen (and go again as it leaves backwards)
      tr.querySelectorAll<HTMLElement>("[data-panel]").forEach((panel) => {
        const left = panel.offsetLeft - shift;
        panel.dataset.in = String(left < window.innerWidth * 0.6 && left + panel.offsetWidth > window.innerWidth * 0.2);
      });
      setStep(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length)));
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
    };
  }, [mode]);

  const isTrack = mode === "track";

  return (
    <section
      ref={section}
      id="approach"
      aria-labelledby="approach-heading"
      data-mode={mode}
      className="tone-light relative z-20 scroll-mt-20 bg-white text-neutral-950"
    >
      {/* The headline, big and light, its letters rising in; the intro to its right */}
      <div className="grid items-end gap-6 px-4 pt-24 pb-12 sm:px-10 sm:pt-32 md:grid-cols-[1fr_auto]">
        <div className="grid gap-3">
          <p className={cn(label, "text-neutral-600")}>How I work</p>
          {/* the same title as Skills and the Daily toolkit: display face, condensed, uppercase */}
          <h2
            id="approach-heading"
            className="scroll-focus font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl"
          >
            {HEADING}
          </h2>
        </div>
        {/* [DRAFT COPY] */}
        <p className="max-w-[34ch] text-lg text-neutral-600 md:pb-6">{APPROACH_INTRO}</p>
      </div>

      {/* The scene: tall, so the scroll has room to carry the track sideways while the stage holds */}
      <div
        ref={scene}
        data-testid="approach-scene"
        className={cn(isTrack ? "relative" : "px-4 pb-24 sm:px-10")}
        style={isTrack ? { height: `${STEPS.length * 2 * 80 + 100}svh` } : undefined}
      >
        <div ref={stage} className={cn(isTrack && "approach-stage sticky top-0 h-svh overflow-hidden")}>
          <ol
            ref={track}
            aria-label="How I work"
            className={cn(isTrack ? "flex h-full w-max will-change-transform" : "mx-auto grid max-w-7xl gap-20")}
          >
            {STEPS.map((s, i) => (
              <li key={s.title} data-step={i} className={cn(isTrack ? "flex h-full" : "grid gap-10")}>
                {/* 1. the statement */}
                <div
                  data-panel=""
                  className={cn(
                    "grid content-center gap-6",
                    isTrack && "approach-panel h-full w-[72vw] max-w-[64rem] px-10 lg:px-16",
                  )}
                >
                  <StepHeading step={s} i={i} />
                  <Statement step={s} />
                  <p className="max-w-[52ch] text-lg leading-relaxed text-neutral-700 sm:text-xl">{s.line}</p>
                </div>

                {/* 2. the tiles, the step's word huge across them */}
                <div data-panel="" className={cn("relative", isTrack && "approach-panel grid h-full w-screen place-items-center bg-neutral-100")}>
                  <div className={cn("relative", isTrack && "approach-grid")}>
                    {isTrack && (
                      <div aria-hidden="true" className="grid h-full grid-cols-5 grid-rows-3">
                        {Array.from({ length: 15 }, (_, c) => (
                          <span key={c} className="border border-neutral-200 bg-neutral-50" />
                        ))}
                      </div>
                    )}
                    <ul
                      aria-label={`${s.title}: methods, tools and where it shows up`}
                      className={cn(isTrack ? "absolute inset-0 grid grid-cols-5 grid-rows-3" : "flex flex-wrap gap-2")}
                    >
                      {s.proof.map((t, k) => {
                        const slot = TILE_SLOTS[k % TILE_SLOTS.length]!;
                        return (
                          <li
                            key={t}
                            className={cn(
                              "approach-tile flex items-center justify-center gap-2 border border-neutral-950/15 bg-white text-center font-mono text-[11px] tracking-[0.12em] text-neutral-950 uppercase",
                              isTrack ? "p-2" : "min-h-11 px-3",
                            )}
                            style={
                              isTrack
                                ? ({ gridColumn: (slot % 5) + 1, gridRow: Math.floor(slot / 5) + 1, "--i": k } as CSSProperties)
                                : undefined
                            }
                          >
                            <span aria-hidden="true" className="size-1.5 shrink-0 bg-brand" />
                            {t}
                          </li>
                        );
                      })}
                    </ul>
                    {isTrack && (
                      <p
                        aria-hidden="true"
                        className="approach-word pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[clamp(4rem,10vw,10rem)] leading-none font-light tracking-[-0.06em]"
                      >
                        {s.word}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>

          {isTrack && (
            <>
              {/* the small black tile with the pink focus mark, turning as you go (decorative) */}
              <span aria-hidden="true" className="approach-tumbler tone-fixed absolute bottom-[12%] left-1/2 z-10 grid size-14 place-items-center bg-black">
                <svg viewBox="0 0 40 40" className="size-9">
                  <rect x="9" y="9" width="22" height="22" fill="none" className="stroke-brand" strokeWidth="2.4" />
                  <rect x="27.5" y="27.5" width="6" height="6" className="fill-brand" />
                </svg>
              </span>
              {/* how far through: a pink line along the bottom, and the step number */}
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-4 px-10 pb-6">
                <span className={cn(label, "tabular-nums text-neutral-600")}>
                  {pad(step + 1)} / {pad(STEPS.length)}
                </span>
                <span className="relative h-px flex-1 bg-neutral-950/15">
                  <span className="approach-progress absolute inset-0 origin-left bg-brand" />
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
