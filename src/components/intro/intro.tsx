"use client";

import { useEffect, useRef, useState } from "react";
import { SiteLogo } from "@/components/site-logo";
import { SiteNav } from "@/components/site-nav";
import { cn } from "@/lib/utils";
import { PULL_DURATION, lensHole, pullFrame } from "./focus-pull";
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
 * Top of the home page: blurry vision, brought into focus, in about three seconds (timings in
 * focus-pull.ts). The first paint is a plain screen with "Blurry / vision ?" huge, pale and
 * very blurred; a FOCUS readout counts to 100% as it sharpens (a focus reading, not a loader: it
 * waits on nothing). Then the pink focus square grows out of the middle of the screen: the cover is
 * cut away inside it, so the real hero shows there, sharp, while the question still hangs outside;
 * it grows past the edges. The hero cards settle inside it (hero-cards.tsx reads the shared
 * pullClock), and the logo and nav appear. Not a gate: no scroll lock, the overlay ignores the pointer, and any scroll,
 * click, touch or key (Esc included) jumps straight to the end. Decorative: screen readers get the
 * hero's own h1. Reduced motion, or arriving on a #link: no intro at all.
 */
export function Intro() {
  const [phase, setPhase] = useState<Phase>("pull");
  const [logoReached, setLogoReached] = useState(false);
  const showLogo = logoReached || phase === "gone";
  const cover = useRef<HTMLDivElement>(null);
  const question = useRef<HTMLParagraphElement>(null);
  const readout = useRef<HTMLParagraphElement>(null);
  const percent = useRef<HTMLSpanElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);

  // The intro: every frame writes the blur, the readout and the square through refs.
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
    const end = () => setPhase("gone");
    const tick = (now: number) => {
      const t = Math.max(0, (now - start) / 1000);
      const f = pullFrame(t);
      const q = question.current;
      if (q) {
        q.style.filter = f.questionBlur > 0 ? `blur(${f.questionBlur}px)` : "none";
        q.style.opacity = String(f.questionOpacity);
      }
      if (percent.current) percent.current.textContent = `${String(f.percent).padStart(2, "0")}%`;
      if (readout.current) readout.current.style.opacity = String(f.readout);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (cover.current) cover.current.style.clipPath = f.lens > 0 ? lensHole(f.lens, w, h) : "none";
      const sq = lens.current;
      if (sq) {
        const side = f.lens * Math.max(w, h) * 1.1;
        sq.style.width = sq.style.height = `${side.toFixed(1)}px`;
        sq.style.opacity = String(f.frame);
      }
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
    const timeout = window.setTimeout(end, (PULL_DURATION + 0.4) * 1000);
    SKIP_EVENTS.forEach((type) => window.addEventListener(type, end, { passive: true }));
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      SKIP_EVENTS.forEach((type) => window.removeEventListener(type, end));
      pullClock.stop();
      delete root.dataset.pullLive;
    };
  }, [phase]);

  // Gone: the hero's own arrival plays (or has played), the header shows.
  useEffect(() => {
    if (phase !== "gone") return;
    document.documentElement.dataset.landed = "";
  }, [phase]);

  // Header band takes the colour of the section under it, so content dissolves into it.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const under = (
        document.elementsFromPoint?.(window.innerWidth / 2, 72) ?? []
      ).find(
        (el) =>
          el.tagName === "SECTION" &&
          getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)",
      );
      if (under)
        band.current?.style.setProperty(
          "--header-bg",
          getComputedStyle(under).backgroundColor,
        );
      // Over the accent section, inverting colours would turn the header cyan (low contrast):
      // switch the logo and nav to plain black there (globals.css [data-header-on]).
      if (under?.hasAttribute("data-accent"))
        document.documentElement.dataset.headerOn = "accent";
      else delete document.documentElement.dataset.headerOn;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Switching theme changes the section colours under the header too
    const themeWatch =
      typeof MutationObserver === "undefined" ? null : new MutationObserver(schedule);
    themeWatch?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      themeWatch?.disconnect();
    };
  }, [phase]);

  return (
    <>
      {/* Header: logo + nav. Subtle: a band in the colour of the section underneath, fading
          downward, so content dissolves under it. The logo and links invert on their own. */}
      <div
        ref={band}
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-x-0 top-0 z-[29] h-24 transition-opacity duration-300 motion-reduce:transition-none",
          "bg-[linear-gradient(to_bottom,var(--header-bg,#000)_50%,transparent)]",
          showLogo ? "opacity-100" : "opacity-0",
        )}
      />
      {/* Skip link, first in tab order once the intro is gone (WCAG 2.4.1) */}
      {phase === "gone" && (
        <a
          href="#hero"
          className="fixed top-3 left-3 z-50 -translate-y-24 bg-white px-4 py-3 font-mono text-xs font-medium tracking-[0.18em] text-black uppercase transition-transform focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Skip to content
        </a>
      )}
      <SiteLogo visible={showLogo} />
      <SiteNav visible={showLogo} />

      {phase !== "gone" && (
        // Decorative and see-through to the pointer: the page under it works from the start
        <div
          data-intro-pull=""
          data-testid="intro"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden text-foreground"
        >
          {/* The cover: a plain screen holding the blurry question. The focus square is cut out of
              it (clip-path), so the real hero shows through, sharp. */}
          <div ref={cover} data-testid="intro-scene" className="intro-cover absolute inset-0 bg-background">
            {/* [DRAFT COPY] */}
            <p
              ref={question}
              className="intro-question absolute inset-x-4 top-1/2 -translate-y-1/2 text-center font-display text-[clamp(4.5rem,19vw,17rem)] leading-[0.84] font-extrabold uppercase [font-stretch:75%]"
            >
              <span className="block">Blurry</span> <span className="block">vision&nbsp;?</span>
            </p>
            {/* A focus reading, not a loader: it counts with the question coming into focus. [DRAFT COPY] */}
            <p ref={readout} className={cn(small, "absolute inset-x-4 bottom-8 text-center text-foreground")}>
              Focus <span ref={percent} className="tabular-nums">00%</span>
            </p>
          </div>

          {/* The pink focus square, growing out of the middle of the screen */}
          <div
            ref={lens}
            className="absolute top-1/2 left-1/2 size-0 -translate-x-1/2 -translate-y-1/2 border-2 border-brand opacity-0"
          />
        </div>
      )}
    </>
  );
}
