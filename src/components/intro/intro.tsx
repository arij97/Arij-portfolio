"use client";

import { useEffect, useRef, useState } from "react";
import { SiteNav } from "@/components/site-nav";
import { cn } from "@/lib/utils";
import { EYES_S, gazeToward, glanceAt, openAt, stepGaze } from "./eyes";
import { PULL_DURATION, pullFrame } from "./focus-pull";
import { pullClock } from "./pull-clock";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * pull — the intro plays over the real hero (about three seconds)
 * gone — the intro is removed for good
 */
type Phase = "pull" | "gone";

/** Any of these ends the intro at once: the visitor wants the page, not the show. */
const SKIP_EVENTS = ["wheel", "pointerdown", "keydown", "touchstart"] as const;

const small = "font-mono text-xs tracking-[0.3em] uppercase";

/**
 * Top of the home page, in about four and a half seconds. The first paint is a plain screen with two
 * eyes in the middle, looking about the room in quick glances (following the pointer if it moves),
 * blinking now and then (eyes.ts), while a FOCUS readout counts to 100% (a focus reading, not a
 * loader: it waits on nothing). Then they look straight at you, blink, and the focus pull plays
 * (timings in focus-pull.ts, starting at EYES_S). Then the cover fades away, the hero's agents start
 * building it (hero-agents.tsx), and the logo and nav appear. Not a gate: no scroll lock, the overlay ignores the pointer, and any scroll,
 * click, touch or key (Esc included) jumps straight to the end. Decorative: screen readers get the
 * hero's own h1. Reduced motion, or arriving on a #link: no intro at all.
 */
export function Intro() {
  const [phase, setPhase] = useState<Phase>("pull");
  const [logoReached, setLogoReached] = useState(false);
  const showLogo = logoReached || phase === "gone";
  const cover = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLParagraphElement>(null);
  const percent = useRef<HTMLSpanElement>(null);
  const eyes = useRef<SVGSVGElement>(null);

  // The intro: every frame writes the eyes, the readout and the fade through refs.
  useEffect(() => {
    if (phase !== "pull") return;
    if (prefersReducedMotion() || window.location.hash) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- needs browser APIs, after mount
      setPhase("gone");
      return;
    }
    const root = document.documentElement;
    const start = performance.now();
    pullClock.start(start);
    root.dataset.pullLive = "";
    let frame = 0;
    let logo = false;
    let last = start;
    let gaze = { x: 0, y: 0 };
    let pointer: { x: number; y: number; at: number } | null = null;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") pointer = { x: e.clientX, y: e.clientY, at: performance.now() };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const end = () => setPhase("gone");
    const tick = (now: number) => {
      const t = Math.max(0, (now - start) / 1000);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // the eyes look around first; the focus pull starts once they've looked straight at you
      const f = pullFrame(t - EYES_S + 1.2);
      const pct = Math.round(100 * Math.min(1, t / EYES_S));
      if (percent.current) percent.current.textContent = `${String(pct).padStart(2, "0")}%`;
      const eyeSvg = eyes.current;
      if (eyeSvg) {
        // they follow the pointer while it moves, otherwise dart about; last of all, straight at you
        const steer = pointer && now - pointer.at < 1200 && t < 2.2 ? gazeToward(pointer.x, pointer.y, window.innerWidth, window.innerHeight) : glanceAt(t);
        gaze = stepGaze(gaze, steer, dt);
        const open = openAt(t);
        eyeSvg.querySelectorAll<SVGGElement>("[data-eye]").forEach((g) => (g.style.transform = `scaleY(${Math.max(0.04, open).toFixed(3)})`));
        eyeSvg.querySelectorAll<SVGGElement>("[data-pupil]").forEach((g) => (g.style.transform = `translate(${(gaze.x * 40).toFixed(2)}px, ${(gaze.y * 26).toFixed(2)}px)`));
        eyeSvg.style.opacity = String(Math.max(0, 1 - f.lens * 2.5));
      }
      if (readout.current) readout.current.style.opacity = String(f.readout);
      // the cover simply fades away, showing the hero (the agents build it once it's gone)
      if (cover.current) cover.current.style.opacity = String(1 - f.lens);
      if (f.landed) root.dataset.landed = "";
      if (f.logo && !logo) {
        logo = true;
        setLogoReached(true);
      }
      if (f.done) return end();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // Nothing can stay stuck: the intro ends on time even if frames stall
    const timeout = window.setTimeout(end, (PULL_DURATION + EYES_S - 1.2 + 0.4) * 1000);
    SKIP_EVENTS.forEach((type) => window.addEventListener(type, end, { passive: true }));
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      SKIP_EVENTS.forEach((type) => window.removeEventListener(type, end));
      window.removeEventListener("pointermove", onMove);
      pullClock.stop();
      delete root.dataset.pullLive;
    };
  }, [phase]);

  // Gone: the hero's own arrival plays (or has played), the header shows.
  useEffect(() => {
    if (phase !== "gone") return;
    document.documentElement.dataset.landed = "";
  }, [phase]);

  return (
    <>
      {/* Skip link, first in tab order once the intro is gone (WCAG 2.4.1) */}
      {phase === "gone" && (
        <a
          href="#hero"
          className="fixed top-3 left-3 z-50 -translate-y-24 bg-white px-4 py-3 font-mono text-xs font-medium tracking-[0.18em] text-black uppercase transition-transform focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Skip to content
        </a>
      )}
      <SiteNav visible={showLogo} />

      {phase !== "gone" && (
        // Decorative and see-through to the pointer: the page under it works from the start
        <div
          data-intro-pull=""
          data-testid="intro"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden text-foreground"
        >
          {/* The cover: a plain screen with the eyes; it fades away to show the hero */}
          <div ref={cover} data-testid="intro-scene" className="intro-cover absolute inset-0 bg-background">
            {/* Two square eyes, looking about the room and blinking, then straight at you */}
            <svg
              ref={eyes}
              data-testid="intro-eyes"
              viewBox="0 0 400 170"
              className="absolute top-1/2 left-1/2 w-[min(72vw,34rem)] -translate-x-1/2 -translate-y-1/2 overflow-visible text-foreground"
            >
              {[108, 292].map((cx, k) => (
                <g key={cx} data-eye={k} className="intro-eye">
                  {/* square eyes, sharp like the focus square */}
                  <rect x={cx - 70} y={25} width={140} height={120} fill="#fff" stroke="currentColor" strokeWidth={5} />
                  <g data-pupil="">
                    <rect x={cx - 24} y={61} width={48} height={48} fill="#0a0a0a" />
                    <rect x={cx + 6} y={67} width={11} height={11} fill="#ff0045" />
                  </g>
                </g>
              ))}
            </svg>
            {/* A focus reading, not a loader: it counts with the particles coming into focus. [DRAFT COPY] */}
            <p ref={readout} className={cn(small, "absolute inset-x-4 bottom-8 text-center text-foreground")}>
              Focus <span ref={percent} className="tabular-nums">00%</span>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
