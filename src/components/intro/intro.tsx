"use client";

import { useEffect, useRef, useState } from "react";
import { SiteLogo } from "@/components/site-logo";
import { SiteNav } from "@/components/site-nav";
import { cn } from "@/lib/utils";
import { PULL_DURATION, lensMask, pullFrame } from "./focus-pull";
import { pullClock } from "./pull-clock";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * pull — the focus pull plays over the real hero (about three seconds)
 * gone — the intro is removed for good
 */
type Phase = "pull" | "gone";

/** Any of these ends the intro at once: the visitor wants the page, not the show. */
const SKIP_EVENTS = ["wheel", "pointerdown", "keydown", "touchstart"] as const;

/**
 * Top of the home page: from blur to focus, in about three seconds (timings in focus-pull.ts).
 * The first paint is already soft: the real hero sits behind misted glass and Arij's name is
 * blurred in the middle. A focus lens sweeps left to right, first over the name, then over the
 * mist, while the hero cards settle into their fan (hero-cards.tsx reads the shared pullClock).
 * The name lifts away, the logo and nav appear, and the middle card's caption rises.
 * Not a gate: there's no counter and no scroll lock, the overlay ignores the pointer, and any
 * scroll, click, touch or key (Esc included) jumps straight to the end. Decorative: screen
 * readers get the hero's own h1. Reduced motion, or arriving on a #link: no intro at all.
 */
export function Intro() {
  const [phase, setPhase] = useState<Phase>("pull");
  const [logoReached, setLogoReached] = useState(false);
  const showLogo = logoReached || phase === "gone";
  const fog = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);

  // The pull: every frame writes the lens, blur and lift through refs.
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
      const f = pullFrame(Math.max(0, (now - start) / 1000));
      const n = name.current;
      if (n) {
        const mask = lensMask(f.nameLens, "#000", "rgb(0 0 0 / 0.3)");
        n.style.maskImage = mask;
        n.style.webkitMaskImage = mask;
        n.style.filter = f.nameBlur > 0 ? `blur(${f.nameBlur}px)` : "none";
        n.style.opacity = String(1 - f.nameOut);
        n.style.transform = `translateY(${(-f.nameOut * 2.5).toFixed(3)}rem)`;
      }
      const m = fog.current;
      if (m) {
        const mask = lensMask(f.mistLens, "transparent", "#000");
        m.style.maskImage = mask;
        m.style.webkitMaskImage = mask;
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
          {/* Misted glass over the real hero; the lens clears it left to right */}
          <div ref={fog} data-testid="intro-scene" className="intro-fog absolute inset-0" />

          {/* Arij's name, blurred at first; the lens sharpens it, then it lifts away */}
          <div
            ref={name}
            data-testid="intro-name"
            className="intro-name absolute inset-x-4 top-1/2 -translate-y-1/2 text-center"
          >
            <p className="intro-line font-display text-6xl leading-[0.88] font-extrabold uppercase [font-stretch:75%] sm:text-8xl">
              <span className="block">Arij</span> <span className="block">Ben Hammadi</span>
            </p>
            {/* [DRAFT COPY] */}
            <p className="intro-line mt-5 font-mono text-xs tracking-[0.3em] uppercase sm:text-sm">
              Design Engineer
            </p>
          </div>
        </div>
      )}
    </>
  );
}
