"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { APPROACH_INTRO, STEPS } from "./approach-data";
import { STEP_VH, runProgress, settle, trackPose } from "./track";

const label = "font-mono text-xs tracking-[0.2em] uppercase";
const pad = (v: number) => String(v).padStart(2, "0");

/**
 * Approach: how Arij works, in five steps, as a card track (the Warp Cards principle in our style).
 * The section is pinned while you scroll past it, and the scroll moves the track sideways: the step
 * in the middle is flat, sharp and outlined pink; its neighbours slide off to the sides and curl
 * away, stretched, softened and faintly split pink / violet at their edges (track.ts). It holds on
 * each step for a moment, then glides on. Each step's number rolls in and its chips come into focus
 * when it reaches the middle; a "Step 02 / 05" gauge under the heading fills as you go.
 * Nothing moves on its own: the track follows the scroll, both ways.
 * Reduced motion, or no JS: not pinned; the steps simply stack, all sharp.
 */
export function Approach() {
  const n = STEPS.length;
  const [pinned, setPinned] = useState(false);
  const [active, setActive] = useState(0);
  const run = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLLIElement | null)[]>([]);
  const gauge = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
    setPinned(typeof window.matchMedia === "function" && !reduced);
  }, []);

  // Pinned: every frame while near the screen, place the cards on the track from the scroll
  useEffect(() => {
    if (!pinned) return;
    let disp = 0;
    let cur = -1;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const el = run.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (box.top > vh * 1.2 || box.bottom < -vh * 0.2) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const raw = runProgress(box.top, el.offsetHeight, vh) * (n - 1);
      disp += (settle(raw) - disp) * (1 - Math.exp(-dt * 4)); // a softer follow: smoother moves
      const near = Math.round(raw);
      if (near !== cur) {
        cur = near;
        setActive(near);
      }
      // the gauge's square glides along its line with the track
      gauge.current?.style.setProperty("--p", (disp / (n - 1)).toFixed(4));
      cards.current.forEach((card, k) => {
        if (!card) return;
        const p = trackPose(k - disp);
        card.style.transform =
          `translate(-50%, -50%) translateX(${p.x.toFixed(2)}%) perspective(1100px) ` +
          `rotateY(${p.turn.toFixed(2)}deg) scale(${p.scale.toFixed(3)}, ${(p.scale * p.stretch).toFixed(3)})`;
        card.style.filter =
          p.blur > 0.05
            ? `blur(${p.blur}px) drop-shadow(${p.split}px 0 0 rgb(255 0 69 / 0.35)) drop-shadow(${-p.split}px 0 0 rgb(75 4 137 / 0.35))`
            : "none";
        card.style.zIndex = String(p.z);
        card.style.opacity = p.shown ? "1" : "0";
      });
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pinned, n]);

  return (
    <section
      id="approach"
      aria-labelledby="approach-heading"
      data-pull={pinned ? "on" : undefined}
      className="tone-light relative z-20 scroll-mt-20 bg-neutral-50 text-neutral-950"
    >
      {/* Pinned: a tall run; its inner part sticks to the screen while the track moves */}
      <div
        ref={run}
        data-testid="approach-run"
        data-pinned={pinned}
        className="relative"
        style={pinned ? { height: `${100 + (n - 1) * STEP_VH}vh` } : undefined}
      >
        <div
          className={cn(
            "grid gap-10 px-4 sm:px-10",
            pinned ? "sticky top-0 h-svh grid-rows-[auto_1fr] overflow-hidden pt-28 pb-10" : "py-24 sm:py-32",
          )}
        >
          <div className="grid gap-3">
            <p className={cn(label, "text-neutral-600")}>How I work</p>
            <h2
              id="approach-heading"
              className="scroll-focus font-display text-5xl leading-[0.9] font-extrabold uppercase [font-stretch:75%] sm:text-7xl"
            >
              Approach
            </h2>
            {/* [DRAFT COPY] */}
            <p className="max-w-[36ch] text-neutral-600">{APPROACH_INTRO}</p>
            {/* The gauge: where you are in the process (decorative: the list itself says it). [DRAFT COPY] label */}
            <div
              data-testid="approach-gauge"
              aria-hidden="true"
              // Only with the track: in the plain stack there's nothing to follow
              className={cn("mt-2 grid w-fit gap-2", !pinned && "hidden")}
            >
              <p className={cn(label, "text-neutral-600")}>
                Step{" "}
                <span className="approach-gauge-n inline-block overflow-hidden align-bottom text-neutral-950">
                  <span key={active} className="approach-roll inline-block tabular-nums">
                    {pad(active + 1)}
                  </span>
                </span>{" "}
                / {pad(n)}
              </p>
              {/* The line: fills pink as the track moves, the hollow focus square riding its end;
                  a small tick at each step. --p (0..1) is set every frame from the scroll. */}
              <div ref={gauge} data-testid="approach-line" className="approach-line relative my-2 h-px w-[min(16rem,60vw)] bg-black/15">
                <span className="approach-line-fill absolute inset-y-0 left-0 bg-brand" />
                {STEPS.map((step, i) => (
                  <span
                    key={step.title}
                    data-reached={i <= active}
                    className="approach-tick absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/25"
                    style={{ left: `${(i / (n - 1)) * 100}%` }}
                  />
                ))}
                <span className="approach-line-square absolute top-1/2 size-[15px] -translate-x-1/2 -translate-y-1/2 border-[1.5px] border-brand bg-neutral-50" />
              </div>
            </div>
          </div>

          {/* The track (pinned) or a simple stack (reduced motion, no JS) */}
          <ol
            aria-label="How I work"
            className={pinned ? "relative min-h-0" : "grid gap-6 md:grid-cols-2 lg:grid-cols-3"}
          >
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                data-active={pinned ? String(i === active) : undefined}
                className={cn(
                  "approach-step",
                  pinned && "absolute top-1/2 left-1/2 w-[min(30rem,84vw)] will-change-transform",
                )}
              >
                <div className="approach-card relative grid gap-4 border border-black/15 bg-neutral-50 p-6 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)] sm:p-8">
                  <div className="flex items-start gap-4 sm:gap-6">
                    {/* The number, big and pink; rolls in when the step reaches the middle (decorative) */}
                    <span
                      data-station=""
                      aria-hidden="true"
                      className="approach-station shrink-0 overflow-hidden font-display text-6xl leading-[0.8] font-extrabold text-brand [font-stretch:75%] sm:text-7xl"
                    >
                      <span className="approach-roll inline-block">{pad(i + 1)}</span>
                    </span>
                    <h3 className="pt-1 font-display text-3xl leading-[0.95] font-extrabold uppercase [font-stretch:75%] sm:text-4xl">
                      {step.title}
                    </h3>
                  </div>
                  <p className="max-w-[48ch] text-lg leading-relaxed text-neutral-950">{step.line}</p>
                  <ul aria-label="Where this shows up" className="flex flex-wrap gap-2">
                    {step.proof.map((p, k) => (
                      <li
                        key={p}
                        // Comes into focus one after another when its step reaches the middle (globals.css)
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
